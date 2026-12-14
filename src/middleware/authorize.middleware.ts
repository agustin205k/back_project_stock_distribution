import type { NextFunction, Request, Response } from 'express';
import { UserRole } from '../shared/enums/role.enum';
import { ForbiddenError, UnauthorizedError } from '../shared/errors/app.error';

export const authorize =
  (...roles: UserRole[]) =>
  (req: Request, _res: Response, next: NextFunction) => {
    if (!req.user) {
      return next(new UnauthorizedError());
    }

    if (!roles.includes(req.user.role as UserRole)) {
      return next(new ForbiddenError());
    }

    next();
  };
