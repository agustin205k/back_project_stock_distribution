import type { Request, Response } from 'express';
import { orderUseCases } from '../useCases/order.useCases';

export const orderController = {
  list: async (_req: Request, res: Response) => {
    res.json(await orderUseCases.list());
  },

  get: async (req: Request, res: Response) => {
    res.json(await orderUseCases.getById(String(req.params.id)));
  },

  create: async (req: Request, res: Response) => {
    res.status(201).json(await orderUseCases.create(req.body));
  },

  updateStatus: async (req: Request, res: Response) => {
    res.json(await orderUseCases.updateStatus(String(req.params.id), req.body.status));
  },

  linkClient: async (req: Request, res: Response) => {
    res.json(await orderUseCases.linkClient(String(req.params.id), String(req.body.client)));
  },

  remove: async (req: Request, res: Response) => {
    await orderUseCases.remove(String(req.params.id));
    res.status(204).send();
  },
};
