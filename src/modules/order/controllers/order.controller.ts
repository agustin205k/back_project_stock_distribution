import type { Request, Response } from 'express';
import { orderUseCases } from '../useCases/order.useCases';

export const orderController = {
  list: async (_req: Request, res: Response) => {
    res.json(await orderUseCases.list());
  },

  create: async (req: Request, res: Response) => {
    const { client, items, paymentMethod, note } = req.body;
    res.status(201).json(await orderUseCases.create({ client, items, paymentMethod, note }));
  },

  changeStatus: async (req: Request, res: Response) => {
    res.json(await orderUseCases.changeStatus(String(req.params.id), req.body.status));
  },
};
