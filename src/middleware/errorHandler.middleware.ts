import { NextFunction, Request, Response } from 'express';

const errorHandler = (
  error: unknown,
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  console.error(error);
  res.status(500).json({ message: 'Error interno del servidor' });
};

export { errorHandler };
