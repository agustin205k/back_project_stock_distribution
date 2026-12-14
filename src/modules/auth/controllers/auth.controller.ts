import type { Request, Response } from 'express';
import { UnauthorizedError } from '../../../shared/errors/app.error';
import { authUseCases } from '../useCases/auth.useCases';

export const authController = {
  login: async (req: Request, res: Response) => {
    const { email, password } = req.body as { email: string; password: string };
    const result = await authUseCases.login(email, password);
    res.json(result);
  },

  me: async (req: Request, res: Response) => {
    if (!req.user) {
      throw new UnauthorizedError();
    }
    const user = await authUseCases.profile(req.user.id);
    res.json(user);
  },
};
