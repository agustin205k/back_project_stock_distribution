import type { Request, Response } from 'express';
import { productUseCases } from '../useCases/product.useCases';

export const productController = {
  list: async (_req: Request, res: Response) => {
    res.json(await productUseCases.list());
  },

  listPublic: async (_req: Request, res: Response) => {
    res.json(await productUseCases.listPublic());
  },

  get: async (req: Request, res: Response) => {
    res.json(await productUseCases.getById(String(req.params.id)));
  },

  create: async (req: Request, res: Response) => {
    res.status(201).json(await productUseCases.create(req.body));
  },

  update: async (req: Request, res: Response) => {
    res.json(await productUseCases.update(String(req.params.id), req.body));
  },

  remove: async (req: Request, res: Response) => {
    await productUseCases.remove(String(req.params.id));
    res.status(204).send();
  },
};
