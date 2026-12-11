/**
 * Único punto de la app que habla con Supabase (lo usan session/cloud.ts,
 * account.ts y store.ts). Sin las variables EXPO_PUBLIC_SUPABASE_* (pruebas,
 * o sin configurar), todo devuelve "sin conexión" y la app funciona en local.
 * Ver docs/09-base-de-datos.md.
 */
import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { Image } from 'expo-image';
import { AppState, Platform } from 'react-native';

import type { CatalogSnapshot } from '@/core/dbCatalog';
import type { ReportRow } from '@/core/report';
import { isCatalogSnapshot, uploadFailure, type OutboxEntry } from '@/core/sync';

const url = process.env.EXPO_PUBLIC_SUPABASE_URL ?? '';
const key = process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? '';
const IMAGES_BUCKET = 'catalog-images';
/** Dónde guarda Supabase la sesión de la cuenta en el móvil. */
const AUTH_STORAGE_KEY = 'visu.auth';

/** ¿Hay base de datos configurada? (En el render estático de la web, no.) */
export const remoteEnabled = Boolean(url && key) && typeof window !== 'undefined';

let client: SupabaseClient | null = null;

/** El cliente se crea la primera vez que hace falta (nunca en el render estático). */
function db(): SupabaseClient | null {
  if (!remoteEnabled) return null;
  if (!client) {
    client = createClient(url, key, {
      auth: {
        storage: AsyncStorage,
        storageKey: AUTH_STORAGE_KEY,
        autoRefreshToken: true,
        persistSession: true,
        detectSessionInUrl: false,
      },
    });
    // En el móvil, la renovación de la sesión solo en primer plano (en la web
    // ya lo hace Supabase con la visibilidad de la pestaña).
    if (Platform.OS !== 'web') {
      const auth = client.auth;
      AppState.addEventListener('change', (status) => {
        if (status === 'active') auth.startAutoRefresh();
        else auth.stopAutoRefresh();
      });
    }
  }
  return client;
}

export interface Account {
  id: string;
  email: string | null;
}

export type AuthResult = { ok: true } | { ok: false; message: string; code?: string };

const OFFLINE: AuthResult = { ok: false, message: 'Sin conexión con el servidor', code: 'offline' };

/** Error de Supabase → resultado, con su código (o 'offline' si no hubo red). */
function authFailure(error: { message: string; code?: string; name?: string }): AuthResult {
  const offline = error.name === 'AuthRetryableFetchError';
  return { ok: false, message: error.message, code: offline ? 'offline' : error.code };
}

/** Tiempo máximo de cada petición: una red colgada no puede bloquear la app. */
const REQUEST_TIMEOUT_MS = 15000;

function timeoutSignal(ms = REQUEST_TIMEOUT_MS): AbortSignal {
  const controller = new AbortController();
  setTimeout(() => controller.abort(), ms);
  return controller.signal;
}

// ------------------------------------------------------------- catálogo

/** Última versión publicada del catálogo (null: sin red o sin configurar). */
export async function fetchCatalogVersion(): Promise<number | null> {
  const supabase = db();
  if (!supabase) return null;
  const { data, error } = await supabase
    .from('catalog_releases')
    .select('version')
    .order('version', { ascending: false })
    .limit(1)
    .abortSignal(timeoutSignal())
    .maybeSingle();
  return error || typeof data?.version !== 'number' ? null : data.version;
}

/** Todo el catálogo publicado en una sola petición (get_catalog). */
export async function fetchCatalogSnapshot(): Promise<CatalogSnapshot | null> {
  const supabase = db();
  if (!supabase) return null;
  const { data, error } = await supabase.rpc('get_catalog').abortSignal(timeoutSignal(60000));
  return !error && isCatalogSnapshot(data) ? data : null;
}

/** URL pública de una foto del catálogo (para las que no van dentro de la app). */
export function imageUrl(file: string): string | null {
  return db()?.storage.from(IMAGES_BUCKET).getPublicUrl(file).data.publicUrl ?? null;
}

/** Descarga ya al móvil las fotos nuevas, para poder verlas luego sin conexión. */
export async function prefetchImages(files: string[]): Promise<void> {
  const urls = files.map(imageUrl).filter((u): u is string => u !== null);
  if (urls.length > 0) await Image.prefetch(urls, 'disk').catch(() => false);
}

// ------------------------------------------------------------- cuenta

/**
 * Cuenta guardada en el móvil, sin esperar a la red (al arrancar sin conexión
 * no hay que esperar a que Supabase intente renovar la sesión).
 */
export async function storedAccount(): Promise<Account | null> {
  if (!remoteEnabled) return null;
  try {
    const raw = await AsyncStorage.getItem(AUTH_STORAGE_KEY);
    const user = raw
      ? (JSON.parse(raw) as { user?: { id?: unknown; email?: unknown } }).user
      : null;
    if (typeof user?.id !== 'string') return null;
    return { id: user.id, email: typeof user.email === 'string' ? user.email : null };
  } catch {
    return null;
  }
}

/**
 * Avisa de cada cambio de la cuenta. `signedOut` = la sesión ha terminado
 * (cerrada aquí, caducada o la cuenta borrada en otro sitio).
 */
export function onAuthChange(
  listener: (account: Account | null, signedOut: boolean) => void,
): () => void {
  const supabase = db();
  if (!supabase) return () => {};
  const { data } = supabase.auth.onAuthStateChange((event, session) => {
    const user = session?.user;
    listener(user ? { id: user.id, email: user.email ?? null } : null, event === 'SIGNED_OUT');
  });
  return () => data.subscription.unsubscribe();
}

/**
 * Envía un código de acceso al email (crea la cuenta si no existe).
 * `captchaToken`: solo cuando se active la protección contra bots en Supabase
 * (Cloudflare Turnstile, ver docs/09-base-de-datos.md); hasta entonces, sin él.
 */
export async function sendEmailCode(email: string, captchaToken?: string): Promise<AuthResult> {
  const supabase = db();
  if (!supabase) return OFFLINE;
  const { error } = await supabase.auth.signInWithOtp({
    email,
    options: { shouldCreateUser: true, ...(captchaToken ? { captchaToken } : {}) },
  });
  return error ? authFailure(error) : { ok: true };
}

/** Comprueba el código recibido por email e inicia la sesión. */
export async function verifyEmailCode(email: string, code: string): Promise<AuthResult> {
  const supabase = db();
  if (!supabase) return OFFLINE;
  const { error } = await supabase.auth.verifyOtp({ email, token: code, type: 'email' });
  return error ? authFailure(error) : { ok: true };
}

/** Cierra la sesión en este móvil. */
export async function signOutRemote(): Promise<void> {
  await db()?.auth.signOut({ scope: 'local' });
}

/** Borra la cuenta y todos sus datos en la nube (delete_my_account). */
export async function deleteAccountRemote(): Promise<boolean> {
  const supabase = db();
  if (!supabase) return false;
  const { error } = await supabase.rpc('delete_my_account');
  return !error;
}

// ------------------------------------------------------------- datos del usuario

/**
 * Guarda una incidencia. Devuelve el código de error de la base de datos
 * (null si ha ido bien; 'offline' si no hay red o no hay base de datos).
 */
export async function insertReport(row: ReportRow): Promise<string | null> {
  const supabase = db();
  if (!supabase) return 'offline';
  try {
    const { error } = await supabase.from('reports').insert(row).abortSignal(timeoutSignal());
    return error ? (error.code ?? '') : null;
  } catch {
    return 'offline';
  }
}

/** Todo lo que la nube guarda de esta cuenta (export_my_data). null: no se pudo. */
export async function fetchMyData(): Promise<unknown> {
  const supabase = db();
  if (!supabase) return null;
  const { data, error } = await supabase.rpc('export_my_data').abortSignal(timeoutSignal(30000));
  return error ? null : data;
}

/** Comunidades guardadas en la cuenta (null: no se pudo leer). */
export async function fetchUserRegions(): Promise<string[] | null> {
  const supabase = db();
  if (!supabase) return null;
  const { data, error } = await supabase
    .from('user_regions')
    .select('region_id')
    .abortSignal(timeoutSignal());
  return error ? null : data.map((row) => String(row.region_id));
}

/** Deja en la cuenta exactamente estas comunidades (una sola operación). */
export async function setUserRegions(regionIds: string[]): Promise<'ok' | 'drop' | 'retry'> {
  const supabase = db();
  if (!supabase) return 'retry';
  const { error } = await supabase
    .rpc('set_my_regions', { region_ids: regionIds })
    .abortSignal(timeoutSignal());
  return error ? uploadFailure(error.code) : 'ok';
}

/**
 * Sube una sesión terminada con sus respuestas. Si ya estaba subida (aunque
 * sea a medias), no duplica nada. `drop`: dato imposible, no reintentar.
 */
export async function uploadEntry(entry: OutboxEntry): Promise<'ok' | 'drop' | 'retry'> {
  const supabase = db();
  if (!supabase) return 'retry';
  const { error: sessionError } = await supabase
    .from('practice_sessions')
    .upsert(entry.session, { onConflict: 'id', ignoreDuplicates: true })
    .abortSignal(timeoutSignal());
  if (sessionError) return uploadFailure(sessionError.code);
  if (entry.answers.length === 0) return 'ok';
  const { error } = await supabase
    .from('answers')
    .upsert(entry.answers, { onConflict: 'session_id,position', ignoreDuplicates: true })
    .abortSignal(timeoutSignal());
  return error ? uploadFailure(error.code) : 'ok';
}
