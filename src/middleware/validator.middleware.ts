import type { NextFunction, Request, Response } from 'express';
import { validationResult } from 'express-validator';
import { ValidationError } from '../shared/errors/app.error';

export const validate = (req: Request, _res: Response, next: NextFunction) => {
  const result = validationResult(req);

  if (!result.isEmpty()) {
    const details = result.array().map((error) => ({
      field: error.type === 'field' ? error.path : undefined,
      message: error.msg,
    }));
    return next(new ValidationError('Datos inválidos', details));
  }

  next();
};
