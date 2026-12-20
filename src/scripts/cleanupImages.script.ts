import 'dotenv/config';
import mongoose from 'mongoose';
import { getCloudinary } from '../config/cloudinary.config';
import { connectDb } from '../config/connectDb.config';
import { Product } from '../modules/product/models/product.model';
import { imageFolder } from '../shared/services/image.service';
import { findOrphans, type CloudinaryResource } from './cleanupImages.helpers';

/**
 * Busca imágenes de productos en Cloudinary que ningún producto usa (por
 * ejemplo, si un guardado se cortó a mitad de camino) y opcionalmente las borra.
 *
 * Solo mira la carpeta del entorno actual (CLOUDINARY_FOLDER) y la compara con
 * la base de MONGO_URI: usá siempre la pareja carpeta/base del mismo entorno.
 *
 * Uso:  pnpm images:cleanup           → solo lista las huérfanas
 *       pnpm images:cleanup --apply   → además las borra
 */
async function listResources(prefix: string): Promise<CloudinaryResource[]> {
  const cloudinary = getCloudinary();
  const resources: CloudinaryResource[] = [];
  let nextCursor: string | undefined;
  do {
    const page = await cloudinary.api.resources({
      type: 'upload',
      resource_type: 'image',
      prefix,
      max_results: 500,
      next_cursor: nextCursor,
    });
    resources.push(...(page.resources as CloudinaryResource[]));
    nextCursor = page.next_cursor;
  } while (nextCursor);
  return resources;
}

async function cleanupImages() {
  const apply = process.argv.includes('--apply');
  const folder = imageFolder('products');

  await connectDb();
  const products = await Product.find({ 'image.publicId': { $exists: true, $ne: null } })
    .select('image.publicId')
    .lean();
  const used = new Set(products.map((product) => product.image!.publicId));

  const resources = await listResources(`${folder}/`);
  const orphans = findOrphans(resources, used);

  console.log(`Carpeta: ${folder}`);
  console.log(`Imágenes en Cloudinary: ${resources.length} · usadas por productos: ${used.size}`);
  if (orphans.length === 0) {
    console.log('No hay imágenes huérfanas.');
    return;
  }

  console.log(`Huérfanas (${orphans.length}):`);
  for (const orphan of orphans) {
    console.log(`  - ${orphan.public_id} (subida ${orphan.created_at})`);
  }

  if (!apply) {
    console.log('No se borró nada. Para borrarlas: pnpm images:cleanup --apply');
    return;
  }

  const cloudinary = getCloudinary();
  const ids = orphans.map((orphan) => orphan.public_id);
  for (let index = 0; index < ids.length; index += 100) {
    await cloudinary.api.delete_resources(ids.slice(index, index + 100), { invalidate: true });
  }
  console.log(`Se borraron ${ids.length} imágenes huérfanas.`);
}

cleanupImages()
  .catch((error: unknown) => {
    const message =
      (error as { error?: { message?: string } }).error?.message ??
      (error instanceof Error ? error.message : String(error));
    console.error('Error en la limpieza de imágenes:', message);
    process.exitCode = 1;
  })
  .finally(() => mongoose.disconnect());
