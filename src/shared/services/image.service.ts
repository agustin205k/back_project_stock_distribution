import type { UploadApiResponse } from 'cloudinary';
import { getCloudinary } from '../../config/cloudinary.config';
import { AppError } from '../errors/app.error';

export interface StoredImage {
  url: string;
  publicId: string;
}

/** Archivo recibido por multer (en memoria). */
export interface ImageFile {
  buffer: Buffer;
  mimetype: string;
}

/** Lado más largo con el que se guarda una imagen: Cloudinary achica las más grandes. */
export const IMAGE_MAX_DIMENSION = 1600;

/**
 * Carpeta de Cloudinary para una sección (por ejemplo "products").
 *
 * La base sale de CLOUDINARY_FOLDER para separar entornos que comparten la
 * cuenta: desarrollo usa "azahares-dev" por defecto y producción debe definir
 * su propia carpeta. Así el script de limpieza de un entorno nunca toca las
 * imágenes del otro.
 */
export function imageFolder(section: string, env: NodeJS.ProcessEnv = process.env): string {
  const base = (env.CLOUDINARY_FOLDER?.trim() || 'azahares-dev').replace(/^\/+|\/+$/g, '');
  return `${base}/${section}`;
}

function cloudinaryClient() {
  try {
    return getCloudinary();
  } catch (error) {
    console.error(error);
    throw new AppError(503, 'El servicio de imágenes no está configurado', 'IMAGES_NOT_CONFIGURED');
  }
}

/** Sube la imagen a la carpeta de la sección y devuelve su URL y su id en Cloudinary. */
export async function uploadImage(file: ImageFile, section: string): Promise<StoredImage> {
  const cloudinary = cloudinaryClient();
  try {
    const result = await new Promise<UploadApiResponse>((resolve, reject) => {
      const stream = cloudinary.uploader.upload_stream(
        {
          folder: imageFolder(section),
          resource_type: 'image',
          // Transformación de entrada: se guarda ya achicada (nunca se agranda).
          transformation: [
            { width: IMAGE_MAX_DIMENSION, height: IMAGE_MAX_DIMENSION, crop: 'limit' },
          ],
        },
        (error, response) => {
          if (error || !response) {
            reject(error ?? new Error('Cloudinary no devolvió respuesta'));
          } else {
            resolve(response);
          }
        },
      );
      stream.end(file.buffer);
    });
    return { url: result.secure_url, publicId: result.public_id };
  } catch (error) {
    console.error('Error al subir la imagen a Cloudinary', error);
    throw new AppError(502, 'No se pudo subir la imagen', 'IMAGE_UPLOAD_FAILED');
  }
}

/**
 * Borra una imagen de Cloudinary. Nunca lanza: se usa después de que la base
 * ya cambió, y un fallo acá no debe deshacer esa operación. Lo que no se pueda
 * borrar lo encuentra después `pnpm images:cleanup`.
 */
export async function deleteImage(publicId: string | null | undefined): Promise<void> {
  if (!publicId) return;
  try {
    await cloudinaryClient().uploader.destroy(publicId, { invalidate: true });
  } catch (error) {
    console.error(`No se pudo borrar la imagen "${publicId}" de Cloudinary`, error);
  }
}

type ImageDeps = {
  upload: (file: ImageFile, section: string) => Promise<StoredImage>;
  remove: (publicId: string) => Promise<void>;
};

const defaultDeps: ImageDeps = { upload: uploadImage, remove: deleteImage };

/**
 * Sube la imagen (si hay) y después guarda. Si el guardado falla, borra la
 * imagen recién subida para que no quede huérfana en Cloudinary.
 */
export async function saveWithImage<T>(
  file: ImageFile | undefined,
  section: string,
  save: (image: StoredImage | undefined) => Promise<T>,
  deps: ImageDeps = defaultDeps,
): Promise<T> {
  const image = file ? await deps.upload(file, section) : undefined;
  try {
    return await save(image);
  } catch (error) {
    if (image) {
      await deps.remove(image.publicId);
    }
    throw error;
  }
}
