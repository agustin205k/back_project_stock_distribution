import type { Request, Response } from 'express';
import { UnauthorizedError } from '../../../shared/errors/app.error';
import { authUseCases } from '../useCases/auth.useCases';

export const authController = {
  login: async (req: Request, res: Response) => {
    const { email, password } = req.body as { email: string; password: string };
    const result = await authUseCases.login(email, password);
    res.json(result);
  },

  forgotPassword: async (req: Request, res: Response) => {
    await authUseCases.requestPasswordReset(String(req.body.email));
    res.json({
      message: 'Si el email está registrado, te mandamos un enlace para cambiar la contraseña.',
    });
  },

  resetPassword: async (req: Request, res: Response) => {
    await authUseCases.resetPassword(String(req.body.token), String(req.body.password));
    res.json({ message: 'Listo, cambiaste tu contraseña. Ya podés iniciar sesión.' });
  },

  me: async (req: Request, res: Response) => {
    if (!req.user) {
      throw new UnauthorizedError();
    }
    const user = await authUseCases.profile(req.user.id);
    res.json(user);
  },
};
