import type { Request, Response } from 'express';
import { supplierUseCases } from '../useCases/supplier.useCases';

export const supplierController = {
  list: async (_req: Request, res: Response) => {
    res.json(await supplierUseCases.list());
  },

  get: async (req: Request, res: Response) => {
    res.json(await supplierUseCases.getById(String(req.params.id)));
  },

  create: async (req: Request, res: Response) => {
    res.status(201).json(await supplierUseCases.create(req.body));
  },

  update: async (req: Request, res: Response) => {
    res.json(await supplierUseCases.update(String(req.params.id), req.body));
  },
};
