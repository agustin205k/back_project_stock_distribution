import type { Request, Response } from 'express';
import { zoneUseCases } from '../useCases/zone.useCases';

export const zoneController = {
  list: async (_req: Request, res: Response) => {
    res.json(await zoneUseCases.list());
  },

  get: async (req: Request, res: Response) => {
    res.json(await zoneUseCases.getById(String(req.params.id)));
  },

  create: async (req: Request, res: Response) => {
    res.status(201).json(await zoneUseCases.create(req.body));
  },

  update: async (req: Request, res: Response) => {
    res.json(await zoneUseCases.update(String(req.params.id), req.body));
  },

  remove: async (req: Request, res: Response) => {
    await zoneUseCases.remove(String(req.params.id));
    res.status(204).send();
  },
};
