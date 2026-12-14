import type { Request, Response } from 'express';
import { clientUseCases } from '../useCases/client.useCases';

export const clientController = {
  list: async (_req: Request, res: Response) => {
    res.json(await clientUseCases.list());
  },

  get: async (req: Request, res: Response) => {
    res.json(await clientUseCases.getById(String(req.params.id)));
  },

  create: async (req: Request, res: Response) => {
    res.status(201).json(await clientUseCases.create(req.body));
  },

  update: async (req: Request, res: Response) => {
    res.json(await clientUseCases.update(String(req.params.id), req.body));
  },

  remove: async (req: Request, res: Response) => {
    await clientUseCases.remove(String(req.params.id));
    res.status(204).send();
  },
};
