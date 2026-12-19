import { getCloudinary } from '../config/cloudinary.config';

/**
 * Comprueba que las credenciales de Cloudinary del .env funcionan.
 *
 * Uso:  pnpm cloudinary:check
 */
async function checkCloudinary() {
  const cloudinary = getCloudinary();
  const result = await cloudinary.api.ping();
  console.log(`Cloudinary conectado (cloud: ${cloudinary.config().cloud_name}, estado: ${result.status})`);
}

checkCloudinary().catch((error: unknown) => {
  const message =
    (error as { error?: { message?: string } }).error?.message ??
    (error instanceof Error ? error.message : String(error));
  console.error('No se pudo conectar a Cloudinary:', message);
  process.exit(1);
});
