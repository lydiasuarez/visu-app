/**
 * Propuestas de paleta basadas en el diseño de Figma Make (estilo "soft").
 * Solo se usan en la vista previa (/design) hasta elegir una; después
 * pasarán a `theme.ts`.
 */
export interface Palette {
  id: string;
  name: string;
  description: string;
  background: string;
  surface: string;
  text: string;
  textMuted: string;
  border: string;
  /** Sombra sólida bajo tarjetas y opciones. */
  shadow: string;
  /** Fondo del botón principal. */
  primary: string;
  /** Sombra sólida del botón principal. */
  primaryShadow: string;
  /** Texto encima del botón principal. */
  onPrimary: string;
  /** Verde para texto (eyebrows, enlaces, iconos activos). */
  primaryInk: string;
  primarySoft: string;
  primaryBorder: string;
  correct: string;
  correctSoft: string;
  correctBorder: string;
  wrong: string;
  wrongInk: string;
  wrongSoft: string;
  wrongBorder: string;
  neutralSoft: string;
  /** Acento rosa: reto del día, chips, tarjetas destacadas. */
  accent: string;
  accentInk: string;
  accentSoft: string;
  accentBorder: string;
  /** Acento naranja: rachas, XP y logros. */
  warm: string;
  warmInk: string;
  warmSoft: string;
  warmBorder: string;
  /** Acento informativo (última sesión, ayudas). */
  info: string;
  infoInk: string;
  infoSoft: string;
  infoBorder: string;
}

/** Opción A: los colores del diseño tal cual. */
const pastel: Palette = {
  id: 'a',
  name: 'Pastel original',
  description: 'Los colores exactos del diseño de Figma Make.',
  background: '#FFFAF1',
  surface: '#FFFFFF',
  text: '#35443C',
  textMuted: '#7C8982',
  border: '#E3E7E1',
  shadow: '#DFE3DC',
  primary: '#69A885',
  primaryShadow: '#477B61',
  onPrimary: '#FFFFFF',
  primaryInk: '#4F8868',
  primarySoft: '#E7F5EB',
  primaryBorder: '#A9CBB8',
  correct: '#69A885',
  correctSoft: '#E4F5E9',
  correctBorder: '#69A885',
  wrong: '#DD7779',
  wrongInk: '#A95759',
  wrongSoft: '#FFF0EF',
  wrongBorder: '#DD7779',
  neutralSoft: '#F1EEE8',
  accent: '#E58FAE',
  accentInk: '#A8476D',
  accentSoft: '#FBEAF0',
  accentBorder: '#F2BED0',
  warm: '#F09A55',
  warmInk: '#A9521B',
  warmSoft: '#FFF0E2',
  warmBorder: '#F5C9A2',
  info: '#69A885',
  infoInk: '#4F8868',
  infoSoft: '#E7F5EB',
  infoBorder: '#A9CBB8',
};

/**
 * Opción B: mismo estilo (fondo crema, verdes suaves, sombras sólidas), pero
 * los colores que llevan texto se oscurecen hasta cumplir WCAG AA (4,5:1).
 */
const accessible: Palette = {
  ...pastel,
  id: 'b',
  name: 'Pastel accesible',
  description: 'Mismo estilo, con los colores de texto y botones oscurecidos para que se lean bien.',
  textMuted: '#5F6D66',
  primary: '#477B61',
  primaryShadow: '#2F5A44',
  primaryInk: '#3F7458',
  correct: '#3F7458',
  wrong: '#C2575A',
  wrongInk: '#A23F43',
  wrongBorder: '#D46A6D',
};

/** Opción C: la B con fondo blanco neutro (sin tono crema). */
const neutral: Palette = {
  ...accessible,
  id: 'c',
  name: 'Accesible · neutro',
  description: 'Como la B, pero con fondo gris muy claro y neutro, sin tono amarillo.',
  background: '#F6F7F6',
  border: '#E1E5E2',
  shadow: '#DADFDB',
  neutralSoft: '#EEF1EF',
};

/**
 * Variantes de la C con otro color principal. Acierto (verde) y fallo (rojo)
 * no cambian: su significado debe ser el mismo en todas.
 */
function tinted(
  id: string,
  name: string,
  tones: { primary: string; shadow: string; ink: string; soft: string; border: string; onPrimary?: string },
  description?: string,
): Palette {
  return {
    ...neutral,
    id,
    name,
    description: description ?? `Fondo neutro de la C con ${name.toLowerCase()} como color principal.`,
    primary: tones.primary,
    primaryShadow: tones.shadow,
    primaryInk: tones.ink,
    primarySoft: tones.soft,
    primaryBorder: tones.border,
    onPrimary: tones.onPrimary ?? neutral.onPrimary,
    // Acierto: mantiene el verde accesible de la C.
    correctSoft: '#E4F5E9',
    correctBorder: '#69A885',
  };
}

const petroleo = tinted('petroleo', 'Azul petróleo', { primary: '#1F5F7A', shadow: '#123F52', ink: '#1F5F7A', soft: '#E3EFF4', border: '#A6C6D4' });
const azul = tinted('azul', 'Azul', { primary: '#2F5FA7', shadow: '#1E4078', ink: '#2D5A9E', soft: '#E6EDF8', border: '#AFC3E4' });
const terracota = tinted('terracota', 'Terracota', { primary: '#B04E32', shadow: '#7E3621', ink: '#A44A30', soft: '#FBEDE8', border: '#E6B9AB' });

/**
 * Paleta pastel propuesta por la usuaria (lavanda, rosa, cielo, mantequilla,
 * crema y carbón suave). Los pasteles no aguantan texto blanco: los botones
 * llevan texto oscuro y cada color tiene una versión oscura para textos.
 */
const lavenderDream: Palette = {
  ...accessible,
  id: 'lavender-dream',
  name: 'Lavender dream',
  description: 'Lavanda como color principal, rosa bebé, azul cielo y amarillo mantequilla sobre crema.',
  background: '#F9F5F1',
  surface: '#FFFFFF',
  text: '#36343D',
  textMuted: '#6B6873',
  border: '#ECE6E0',
  shadow: '#E4DDD6',
  primary: '#A995E8',
  primaryShadow: '#8670D0',
  onPrimary: '#2F2D36',
  primaryInk: '#6549B8',
  primarySoft: '#EFEBFB',
  primaryBorder: '#CFC3F3',
  correctSoft: '#E4F5E9',
  correctBorder: '#69A885',
  neutralSoft: '#F3EEE9',
  accent: '#F4B8CB',
  accentInk: '#A8476D',
  accentSoft: '#FDEEF3',
  accentBorder: '#F4B8CB',
  warm: '#F8E7A8',
  warmInk: '#7D5F00',
  warmSoft: '#FDF7DF',
  warmBorder: '#EFD98A',
  info: '#B9DDF5',
  infoInk: '#2D6690',
  infoSoft: '#EAF5FC',
  infoBorder: '#B9DDF5',
};

/** Verde que predomina, con el rosa bebé y el amarillo mantequilla de Lavender dream. */
const babyGreen = {
  primaryInk: '#3B6E53',
  primarySoft: '#E6F4EC',
  primaryBorder: '#B5DCC5',
  info: '#9ED3B4',
  infoInk: '#3B6E53',
  infoSoft: '#E6F4EC',
  infoBorder: '#B5DCC5',
};

const verdePastel: Palette = {
  ...lavenderDream,
  ...babyGreen,
  id: 'verde-pastel',
  name: 'Verde pastel',
  description: 'Verde suave que predomina, con rosa bebé y amarillo mantequilla. Botones con texto oscuro.',
  primary: '#9ED3B4',
  primaryShadow: '#72B48E',
  onPrimary: '#2F2D36',
};

const verdeSalvia: Palette = {
  ...lavenderDream,
  ...babyGreen,
  id: 'verde-salvia',
  name: 'Verde salvia',
  description: 'Verde medio que predomina, con rosa bebé y amarillo mantequilla. Botones con texto blanco.',
  primary: '#4A8063',
  primaryShadow: '#325A45',
  onPrimary: '#FFFFFF',
};

/**
 * Verdes vivos con texto blanco. La sombra del botón es verde bebé (no casi
 * negra) y el verde bebé queda para fondos suaves y detalles.
 */
const verdeHoja: Palette = {
  ...lavenderDream,
  ...babyGreen,
  id: 'verde-hoja',
  name: 'Verde hoja',
  description: 'Verde natural y luminoso con texto blanco; rosa bebé y amarillo para los detalles.',
  primary: '#2A855A',
  primaryShadow: '#9ED3B4',
  onPrimary: '#FFFFFF',
  primaryInk: '#236F4B',
  primaryBorder: '#9ED3B4',
};

const verdeMenta: Palette = {
  ...lavenderDream,
  ...babyGreen,
  id: 'verde-menta',
  name: 'Verde menta',
  description: 'Verde fresco tirando a menta con texto blanco; rosa bebé y amarillo para los detalles.',
  primary: '#1F8660',
  primarySoft: '#E3F5EE',
  primaryShadow: '#9CD8C0',
  onPrimary: '#FFFFFF',
  primaryInk: '#1A6E4F',
  primaryBorder: '#9CD8C0',
  info: '#9CD8C0',
  infoInk: '#1A6E4F',
  infoSoft: '#E3F5EE',
  infoBorder: '#9CD8C0',
};

/** El verde de la opción C con el rosa bebé y el amarillo mantequilla como complementos. */
const verdeRosaBebe: Palette = {
  ...neutral,
  id: 'verde-rosa-bebe',
  name: 'Verde C + rosa bebé',
  description: 'El verde de la opción C, con rosa bebé y amarillo mantequilla como complementos.',
  accent: lavenderDream.accent,
  accentInk: lavenderDream.accentInk,
  accentSoft: lavenderDream.accentSoft,
  accentBorder: lavenderDream.accentBorder,
  warm: lavenderDream.warm,
  warmInk: lavenderDream.warmInk,
  warmSoft: lavenderDream.warmSoft,
  warmBorder: lavenderDream.warmBorder,
  info: neutral.primary,
  infoInk: neutral.primaryInk,
  infoSoft: neutral.primarySoft,
  infoBorder: neutral.primaryBorder,
};

/** Paletas que se muestran en la vista previa. */
export const palettes: Palette[] = [
  verdeRosaBebe,
  verdeHoja,
  verdeMenta,
  lavenderDream,
  {
    ...neutral,
    info: neutral.primary,
    infoInk: neutral.primaryInk,
    infoSoft: neutral.primarySoft,
    infoBorder: neutral.primaryBorder,
    id: 'verde-rosa',
    name: 'Verde + rosa',
    description: 'Verde como color principal, rosa para lo destacado y naranja para rachas y logros.',
  },
];

const soloVerde: Palette =
{
    ...neutral,
    id: 'verde',
    name: 'Solo verde',
    description: 'La opción C sin acentos, para comparar.',
    accent: neutral.primary,
    accentInk: neutral.primaryInk,
    accentSoft: neutral.primarySoft,
    accentBorder: neutral.primaryBorder,
    warm: neutral.primary,
    warmInk: neutral.primaryInk,
    warmSoft: neutral.primarySoft,
    warmBorder: neutral.primaryBorder,
    info: neutral.primary,
    infoInk: neutral.primaryInk,
    infoSoft: neutral.primarySoft,
    infoBorder: neutral.primaryBorder,
  };

const violetas: Palette[] = [
  tinted('violeta', 'Violeta', { primary: '#7448A0', shadow: '#513173', ink: '#6E4498', soft: '#F2ECF8', border: '#CDB9E2' }),
  tinted(
    'lavanda',
    'Lavanda pastel',
    { primary: '#C8B6F0', shadow: '#9E89D6', ink: '#6A4AA0', soft: '#F1ECFC', border: '#CDBDF1', onPrimary: '#2E2547' },
    'Botones en lavanda suave con texto oscuro.',
  ),
  tinted('malva', 'Malva', { primary: '#8E5578', shadow: '#663A55', ink: '#87506F', soft: '#F7ECF2', border: '#DDBACE' }),
  tinted('ciruela', 'Ciruela', { primary: '#8A3F6E', shadow: '#622B4E', ink: '#843C69', soft: '#F7EAF2', border: '#DDB2CC' }),
  tinted('indigo', 'Índigo', { primary: '#4B50A8', shadow: '#33377A', ink: '#474CA0', soft: '#ECEDF8', border: '#BABDE6' }),
];

/** Paletas descartadas, se guardan como referencia. */
export const discardedPalettes: Palette[] = [pastel, accessible, petroleo, azul, terracota, ...violetas, soloVerde, verdePastel, verdeSalvia];

function luminance(hex: string): number {
  const channels = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
  const [r, g, b] = channels.map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** Ratio de contraste WCAG entre dos colores #RRGGBB. */
export function contrast(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}
