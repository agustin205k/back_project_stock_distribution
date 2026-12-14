import type { NextFunction, Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import { UnauthorizedError } from '../shared/errors/app.error';
import { UserRole } from '../shared/enums/role.enum';

export interface AuthTokenPayload {
  sub: string;
  email: string;
  role: UserRole;
}

export interface AuthenticatedUser {
  id: string;
  email: string;
  role: UserRole;
}

export const authenticate = (req: Request, _res: Response, next: NextFunction) => {
  const header = req.headers.authorization;

  if (!header?.startsWith('Bearer ')) {
    return next(new UnauthorizedError('Falta el token de autenticación'));
  }

  const secret = process.env.JWT_KEY;
  if (!secret) {
    return next(new Error('JWT_KEY no está definida en las variables de entorno'));
  }

  try {
    const payload = jwt.verify(header.slice(7), secret) as AuthTokenPayload;
    req.user = { id: payload.sub, email: payload.email, role: payload.role };
    next();
  } catch {
    next(new UnauthorizedError('Token inválido o vencido'));
  }
};
