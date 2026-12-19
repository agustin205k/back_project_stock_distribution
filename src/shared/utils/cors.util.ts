const DEFAULT_ORIGIN = 'http://localhost:5173';

/**
 * Orígenes permitidos por CORS. CORS_ORIGIN acepta varias URLs separadas por
 * coma, por ejemplo: "https://azahares.vercel.app,http://localhost:5173".
 */
export function parseAllowedOrigins(value: string | undefined): string[] {
  const origins = (value ?? DEFAULT_ORIGIN)
    .split(',')
    .map((origin) => origin.trim().replace(/\/+$/, ''))
    .filter(Boolean);
  return origins.length > 0 ? origins : [DEFAULT_ORIGIN];
}
