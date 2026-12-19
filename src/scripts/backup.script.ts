import 'dotenv/config';
import fs from 'node:fs/promises';
import path from 'node:path';
import { promisify } from 'node:util';
import { gzip } from 'node:zlib';
import mongoose from 'mongoose';
import { connectDb } from '../config/connectDb.config';
import {
  backupFolderName,
  isBackupCollection,
  serializeDocuments,
  type BackupManifest,
} from './backup.helpers';

const gzipAsync = promisify(gzip);

/**
 * Copia de seguridad de toda la base: un archivo .json.gz por colección y un
 * manifest.json con la cantidad de documentos de cada una.
 *
 * Uso:  pnpm backup            → guarda en ./backups/<fecha>
 *       BACKUP_DIR=/ruta pnpm backup
 */
async function backup() {
  await connectDb();
  const db = mongoose.connection.db;
  if (!db) throw new Error('No hay conexión a la base');

  const root = path.resolve(process.env.BACKUP_DIR ?? 'backups');
  const folder = path.join(root, backupFolderName(new Date()));
  await fs.mkdir(folder, { recursive: true });

  const manifest: BackupManifest = {
    database: db.databaseName,
    createdAt: new Date().toISOString(),
    collections: [],
  };

  const collections = (await db.listCollections({}, { nameOnly: true }).toArray())
    .map((collection) => collection.name)
    .filter(isBackupCollection)
    .sort();

  for (const name of collections) {
    const documents = await db.collection(name).find().toArray();
    const file = `${name}.json.gz`;
    await fs.writeFile(path.join(folder, file), await gzipAsync(serializeDocuments(documents)));
    manifest.collections.push({ name, documents: documents.length, file });
    console.log(`  ✔ ${name}: ${documents.length} documentos`);
  }

  await fs.writeFile(path.join(folder, 'manifest.json'), JSON.stringify(manifest, null, 2));
  console.log(`Backup de "${db.databaseName}" listo en ${folder}`);
}

backup()
  .then(() => mongoose.disconnect())
  .catch(async (error) => {
    console.error('Error en el backup:', error);
    await mongoose.disconnect();
    process.exit(1);
  });
