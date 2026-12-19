import mongoose from 'mongoose';

const { EJSON } = mongoose.mongo.BSON;

export interface BackupManifest {
  database: string;
  createdAt: string;
  collections: Array<{ name: string; documents: number; file: string }>;
}

/** Nombre de carpeta ordenable por fecha, sin caracteres raros: 2026-12-18T03-00-00Z */
export function backupFolderName(date: Date): string {
  return date.toISOString().replace(/\.\d{3}Z$/, 'Z').replace(/:/g, '-');
}

/**
 * Serializa documentos en Extended JSON: conserva ObjectId, fechas y decimales,
 * así la restauración deja los datos exactamente igual.
 */
export function serializeDocuments(documents: unknown[]): string {
  return EJSON.stringify(documents, { relaxed: false });
}

export function parseDocuments(text: string): Record<string, unknown>[] {
  const parsed = EJSON.parse(text, { relaxed: false });
  if (!Array.isArray(parsed)) {
    throw new Error('El archivo de backup no contiene una lista de documentos');
  }
  return parsed as Record<string, unknown>[];
}

/** Ignora las colecciones internas de MongoDB. */
export function isBackupCollection(name: string): boolean {
  return !name.startsWith('system.');
}

/** Devuelve el nombre de la base de una URI de MongoDB ("test" si no tiene). */
export function databaseNameFromUri(uri: string): string {
  const match = uri.match(/^mongodb(?:\+srv)?:\/\/[^/]+\/([^?]*)/);
  return match?.[1] ? decodeURIComponent(match[1]) : 'test';
}
