// Configuración de Metro (la de Expo por defecto).
const path = require('node:path');

const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);

// Pruebas e2e (playwright.config.ts pone VISU_E2E): en desarrollo, Expo mete los
// .env en la app aunque se le pasen otras variables, y la app de pruebas hablaría
// con el Supabase real. Aquí se ignoran: mandan las variables de playwright.
if (process.env.VISU_E2E) {
  const escape = (p) => p.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const envFiles = new RegExp(`^${escape(path.join(__dirname, '.env'))}(\\..*)?$`);
  const previous = config.resolver.blockList;
  config.resolver.blockList = [
    ...(Array.isArray(previous) ? previous : previous ? [previous] : []),
    envFiles,
  ];
  // Caché propia: no reutiliza código compilado por otro servidor con el .env.
  const { FileStore } = require('metro-cache');
  config.cacheStores = [new FileStore({ root: process.env.VISU_E2E })];
}

module.exports = config;
