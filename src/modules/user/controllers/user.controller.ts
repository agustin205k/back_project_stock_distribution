import type { Request, Response } from 'express';
import { userUseCases } from '../useCases/user.useCases';

export const userController = {
  list: async (_req: Request, res: Response) => {
    const users = await userUseCases.list();
    res.json(users);
  },

  get: async (req: Request, res: Response) => {
    const user = await userUseCases.getById(String(req.params.id));
    res.json(user);
  },

  create: async (req: Request, res: Response) => {
    const user = await userUseCases.create(req.body);
    res.status(201).json(user);
  },

  update: async (req: Request, res: Response) => {
    const user = await userUseCases.update(String(req.params.id), req.body);
    res.json(user);
  },

  remove: async (req: Request, res: Response) => {
    await userUseCases.deactivate(String(req.params.id));
    res.status(204).send();
  },
};
