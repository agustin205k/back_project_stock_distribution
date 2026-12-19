import type { Request, Response } from 'express';
import { saleUseCases } from '../useCases/sale.useCases';

export const saleController = {
  list: async (_req: Request, res: Response) => {
    res.json(await saleUseCases.list());
  },

  get: async (req: Request, res: Response) => {
    res.json(await saleUseCases.getById(String(req.params.id)));
  },

  create: async (req: Request, res: Response) => {
    const createdBy = req.user?.id;
    res.status(201).json(await saleUseCases.create({ ...req.body, createdBy }));
  },
};
