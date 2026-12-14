import jwt, { type SignOptions } from 'jsonwebtoken';
import { UserRole } from '../../../shared/enums/role.enum';

export interface AuthTokenPayload {
  sub: string;
  email: string;
  role: UserRole;
}

export const signToken = (payload: AuthTokenPayload): string => {
  const secret = process.env.JWT_KEY;
  if (!secret) {
    throw new Error('JWT_KEY no está definida en las variables de entorno');
  }

  const expiresIn = (process.env.JWT_EXPIRES_IN ?? '1d') as SignOptions['expiresIn'];
  return jwt.sign(payload, secret, { expiresIn });
};
