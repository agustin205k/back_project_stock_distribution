
import { type RequestHandler } from "express";
import multer, { MulterError } from "multer";

const IMAGE_FIELD = "image";
const MAX_BYTES = 5 * 1024 * 1024; // 5 MB
const ALLOWED_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: MAX_BYTES,
    files: 1,
  },
  fileFilter: (_req, file, callback) => {
    if (!ALLOWED_TYPES.has(file.mimetype)) {
      callback(new Error("TIPO-DE-ARCHIVO-INVALIDO"));
      return;
    }
    callback(null, true);
  },
});

// Recibe una sola imagen (campo "imagen") en memoria. Si la petición no es
// multipart (p. ej. el JSON actual del frontend), pasa sin tocar nada.
const uploadImageMiddleware: RequestHandler = (req, res, next) => {
  upload.single(IMAGE_FIELD)(req, res, (error) => {
    if (error) {
      if (error instanceof MulterError && error.code === "LIMIT_FILE_SIZE") {
        res.status(400).json({
          message: "La imagen supera el tamaño máximo de 5 MB",
        });
        return;
      }

      if (error.message === "TIPO-DE-ARCHIVO-INVALIDO") {
        res.status(400).json({
          message: "Formato de imagen no admitido. Usá JPG, PNG o WEBP",
        });
        return;
      }

      res.status(400).json({
        message: "No se pudo recibir la imagen",
      });
      return;
    }

    // Validación de tamaño también después de recibir el archivo.
    if (req.file && req.file.size > MAX_BYTES) {
      res.status(400).json({
        message: "La imagen supera el tamaño máximo de 5 MB",
      });
      return;
    }

    next();
  });
};

export { uploadImageMiddleware, IMAGE_FIELD, MAX_BYTES };
