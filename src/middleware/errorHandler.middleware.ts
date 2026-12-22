import type { NextFunction, Request, Response } from 'express';
import mongoose from 'mongoose';
import { AppError } from '../shared/errors/app.error';

const errorHandler = (
  error: unknown,
  _req: Request,
  res: Response,
  _next: NextFunction,
) => {
  if (error instanceof AppError) {
    return res.status(error.statusCode).json({
      message: error.message,
      code: error.code,
      details: error.details,
    });
  }

  if (error instanceof mongoose.Error.ValidationError) {
    return res.status(422).json({
      message: 'Datos inválidos',
      details: Object.values(error.errors).map((item) => item.message),
    });
  }

  if (typeof error === 'object' && error !== null && (error as { code?: number }).code === 11000) {
    return res.status(409).json({ message: 'Ese valor ya está registrado' });
  }

  // Errores de Express al leer el pedido: JSON mal formado o demasiado grande.
  const status = (error as { status?: unknown } | null)?.status;
  if (typeof status === 'number' && status >= 400 && status < 500) {
    return res.status(status).json({ message: 'No se pudo leer el pedido' });
  }

  console.error(error);
  res.status(500).json({ message: 'Error interno del servidor' });
};

export { errorHandler };
