import type { NextFunction, Request, Response } from 'express';
import multer from 'multer';
import { AppError, BadRequestError } from '../shared/errors/app.error';

/** Vercel rechaza cuerpos de más de 4,5 MB: el límite deja margen para los demás campos. */
export const IMAGE_MAX_BYTES = 4 * 1024 * 1024;
export const IMAGE_MIME_TYPES = ['image/jpeg', 'image/png', 'image/webp'];

const upload = multer({
  // En memoria: en Vercel no se puede escribir en disco, y el archivo va directo a Cloudinary.
  storage: multer.memoryStorage(),
  limits: { fileSize: IMAGE_MAX_BYTES, files: 1, fields: 5 },
  fileFilter: (_req, file, callback) => {
    if (IMAGE_MIME_TYPES.includes(file.mimetype)) {
      callback(null, true);
    } else {
      callback(new BadRequestError('La imagen debe ser JPG, PNG o WebP'));
    }
  },
});

function toUploadError(error: unknown): unknown {
  if (error instanceof multer.MulterError) {
    if (error.code === 'LIMIT_FILE_SIZE') {
      return new AppError(413, 'La imagen no puede superar los 4 MB', 'IMAGE_TOO_LARGE');
    }
    if (error.code === 'LIMIT_UNEXPECTED_FILE' || error.code === 'LIMIT_FILE_COUNT') {
      return new BadRequestError('Se acepta una sola imagen, en el campo "image"');
    }
    return new BadRequestError('No se pudo leer el formulario');
  }
  return error;
}

/**
 * En multipart los datos llegan como texto. El front manda los campos del
 * recurso como JSON en el campo "data", así los validadores reciben los mismos
 * tipos que con un body JSON (números, booleanos, null).
 */
export function parseDataField(body: unknown): Record<string, unknown> {
  const raw = (body as { data?: unknown } | undefined)?.data;
  if (raw === undefined) return {};

  let parsed: unknown;
  try {
    parsed = typeof raw === 'string' ? JSON.parse(raw) : undefined;
  } catch {
    parsed = undefined;
  }
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    throw new BadRequestError('El campo "data" debe ser un objeto JSON');
  }
  return parsed as Record<string, unknown>;
}

/**
 * Acepta una imagen opcional en el campo `field` (multipart/form-data).
 * Los pedidos JSON pasan sin cambios.
 */
export function imageUpload(field = 'image') {
  const single = upload.single(field);
  return (req: Request, res: Response, next: NextFunction) => {
    if (!req.is('multipart/form-data')) {
      next();
      return;
    }
    single(req, res, (error: unknown) => {
      if (error) {
        next(toUploadError(error));
        return;
      }
      try {
        req.body = parseDataField(req.body);
        next();
      } catch (parseError) {
        next(parseError);
      }
    });
  };
}
