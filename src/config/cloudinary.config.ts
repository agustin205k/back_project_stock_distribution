import 'dotenv/config';
import { v2 as cloudinary } from 'cloudinary';

const REQUIRED_VARS = [
  'CLOUDINARY_CLOUD_NAME',
  'CLOUDINARY_API_KEY',
  'CLOUDINARY_API_SECRET',
] as const;

type CloudinaryEnv = {
  cloudName: string;
  apiKey: string;
  apiSecret: string;
};

/**
 * Lee las credenciales de Cloudinary. Si falta alguna, lanza un error que
 * nombra las que faltan (sin mostrar ningún valor).
 */
function readCloudinaryEnv(env: NodeJS.ProcessEnv = process.env): CloudinaryEnv {
  const missing = REQUIRED_VARS.filter((name) => !env[name]?.trim());
  if (missing.length > 0) {
    throw new Error(`Faltan variables de entorno de Cloudinary: ${missing.join(', ')}`);
  }

  return {
    cloudName: env.CLOUDINARY_CLOUD_NAME!.trim(),
    apiKey: env.CLOUDINARY_API_KEY!.trim(),
    apiSecret: env.CLOUDINARY_API_SECRET!.trim(),
  };
}

let configured = false;

/**
 * Devuelve el cliente de Cloudinary ya configurado.
 *
 * La configuración se hace en el primer uso y no al arrancar: así la API
 * funciona aunque Cloudinary no esté configurado, y solo fallan las rutas que
 * suben o borran imágenes.
 */
function getCloudinary() {
  if (!configured) {
    const { cloudName, apiKey, apiSecret } = readCloudinaryEnv();
    cloudinary.config({
      cloud_name: cloudName,
      api_key: apiKey,
      api_secret: apiSecret,
      secure: true,
    });
    configured = true;
  }
  return cloudinary;
}

export { getCloudinary, readCloudinaryEnv };
