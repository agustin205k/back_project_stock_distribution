
import { v2 as cloudinary } from "cloudinary";

type UploadedImage = {
  secureUrl: string;
  publicId: string;
};

const PRODUCTS_FOLDER = "products";

function getConfiguration() {
  const cloudName = process.env.CLOUDINARY_CLOUD_NAME;
  const apiKey = process.env.CLOUDINARY_API_KEY;
  const apiSecret = process.env.CLOUDINARY_API_SECRET;

  // Nunca incluimos los valores en el mensaje: solo decimos qué falta.
  if (!cloudName || !apiKey || !apiSecret) {
    const missing = [
      !cloudName ? "CLOUDINARY_CLOUD_NAME" : null,
      !apiKey ? "CLOUDINARY_API_KEY" : null,
      !apiSecret ? "CLOUDINARY_API_SECRET" : null,
    ]
      .filter((key): key is string => key !== null)
      .join(", ");

    throw new Error(
      `CLOUDINARY-CONFIG-INCOMPLETA: faltan variables de entorno (${missing})`,
    );
  }

  return { cloudName, apiKey, apiSecret };
}

let configured = false;

function ensureConfiguration() {
  if (configured) return;

  // El API Secret se pasa al SDK en memoria; jamás se registra ni se devuelve.
  const { cloudName, apiKey, apiSecret } = getConfiguration();

  cloudinary.config({
    cloud_name: cloudName,
    api_key: apiKey,
    api_secret: apiSecret,
    secure: true,
  });

  configured = true;
}

const cloudinaryServices = {
  uploadImage: async (
    buffer: Buffer,
    folder: string = PRODUCTS_FOLDER,
  ): Promise<UploadedImage> => {
    ensureConfiguration();

    return await new Promise<UploadedImage>((resolve, reject) => {
      const stream = cloudinary.uploader.upload_stream(
        {
          folder: folder,
          resource_type: "image",
        },
        (error, result) => {
          if (error || !result) {
            reject(
              new Error(
                `CLOUDINARY-SUBIDA-ERROR: ${error?.message ?? "sin resultado"}`,
              ),
            );
            return;
          }

          resolve({
            secureUrl: result.secure_url,
            publicId: result.public_id,
          });
        },
      );

      stream.end(buffer);
    });
  },

  removeImage: async (publicId: string): Promise<void> => {
    ensureConfiguration();

    const result = await cloudinary.uploader.destroy(publicId, {
      resource_type: "image",
    });

    if (result.result !== "ok" && result.result !== "not found") {
      throw new Error(
        `CLOUDINARY-ELIMINACION-ERROR: ${String(result.result)}`,
      );
    }
  },
};

export { cloudinaryServices };
export type { UploadedImage };
