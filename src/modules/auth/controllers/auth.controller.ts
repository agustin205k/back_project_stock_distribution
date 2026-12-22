import type { Request, Response } from 'express';
import { UserRole } from '../../../shared/enums/role.enum';
import { UnauthorizedError } from '../../../shared/errors/app.error';
import { authUseCases } from '../useCases/auth.useCases';

export const authController = {
  login: async (req: Request, res: Response) => {
    const { email, password } = req.body as { email: string; password: string };
    const result = await authUseCases.login(email, password);
    res.json(result);
  },

  unlockAdmin: async (req: Request, res: Response) => {
    if (!req.user) {
      throw new UnauthorizedError();
    }
    res.json(await authUseCases.unlockAdmin(req.user.id, String(req.body.code)));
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
    const user = await authUseCases.profile(req.user.id, req.user.role as UserRole);
    res.json(user);
  },
};
