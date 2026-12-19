import type { Request, Response } from 'express';
import { containerUseCases } from '../useCases/container.useCases';

export const containerController = {
  list: async (_req: Request, res: Response) => {
    res.json(await containerUseCases.list());
  },

  get: async (req: Request, res: Response) => {
    res.json(await containerUseCases.getById(String(req.params.id)));
  },

  create: async (req: Request, res: Response) => {
    res.status(201).json(await containerUseCases.create(req.body));
  },

  update: async (req: Request, res: Response) => {
    res.json(await containerUseCases.update(String(req.params.id), req.body));
  },

  remove: async (req: Request, res: Response) => {
    await containerUseCases.remove(String(req.params.id));
    res.status(204).send();
  },
};
