import type { Request, Response } from 'express';
import { inventoryUseCases } from '../useCases/inventory.useCases';

export const inventoryController = {
  list: async (_req: Request, res: Response) => {
    res.json(await inventoryUseCases.list());
  },

  create: async (req: Request, res: Response) => {
    const createdBy = req.user?.id;
    res.status(201).json(await inventoryUseCases.create({ ...req.body, createdBy }));
  },
};
