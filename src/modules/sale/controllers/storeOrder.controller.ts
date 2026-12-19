import type { Request, Response } from 'express';
import { storeOrderUseCases } from '../useCases/storeOrder.useCases';

export const storeOrderController = {
  create: async (req: Request, res: Response) => {
    res.status(201).json(await storeOrderUseCases.createPublicOrder(req.body));
  },
};
