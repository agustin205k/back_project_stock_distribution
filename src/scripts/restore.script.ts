import 'dotenv/config';
import fs from 'node:fs/promises';
import path from 'node:path';
import { promisify } from 'node:util';
import { gunzip } from 'node:zlib';
import mongoose from 'mongoose';
import { connectDb } from '../config/connectDb.config';
import { databaseNameFromUri, parseDocuments, type BackupManifest } from './backup.helpers';

const gunzipAsync = promisify(gunzip);

/**
 * Restaura un backup hecho con `pnpm backup`. REEMPLAZA las colecciones del
 * backup en la base de MONGO_URI, por eso pide confirmar el nombre de la base.
 *
 * Uso:  pnpm restore backups/2026-12-18T03-00-00Z --confirm=<nombre-de-la-base>
 */
async function restore() {
  const folderArg = process.argv[2];
  const confirm = process.argv.find((arg) => arg.startsWith('--confirm='))?.split('=')[1];
  const target = databaseNameFromUri(process.env.MONGO_URI ?? '');

  if (!folderArg || folderArg.startsWith('--')) {
    throw new Error('Indicá la carpeta del backup: pnpm restore backups/<fecha> --confirm=<base>');
  }
  if (confirm !== target) {
    throw new Error(
      `Esto reemplaza datos de la base "${target}". Para confirmar agregá --confirm=${target}`,
    );
  }

  const folder = path.resolve(folderArg);
  const manifest = JSON.parse(
    await fs.readFile(path.join(folder, 'manifest.json'), 'utf8'),
  ) as BackupManifest;

  await connectDb();
  const db = mongoose.connection.db;
  if (!db) throw new Error('No hay conexión a la base');

  console.log(`Restaurando backup de "${manifest.database}" (${manifest.createdAt}) en "${db.databaseName}"`);

  for (const { name, file, documents: expected } of manifest.collections) {
    const raw = await gunzipAsync(await fs.readFile(path.join(folder, file)));
    const documents = parseDocuments(raw.toString('utf8'));
    if (documents.length !== expected) {
      throw new Error(`${file}: tiene ${documents.length} documentos y el manifiesto dice ${expected}`);
    }

    const collection = db.collection(name);
    await collection.deleteMany({});
    if (documents.length > 0) {
      await collection.insertMany(documents);
    }
    console.log(`  ✔ ${name}: ${documents.length} documentos`);
  }

  console.log('Restauración completa');
}

restore()
  .then(() => mongoose.disconnect())
  .catch(async (error) => {
    console.error('Error en la restauración:', error instanceof Error ? error.message : error);
    await mongoose.disconnect();
    process.exit(1);
  });
