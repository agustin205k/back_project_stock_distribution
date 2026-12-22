import type { Request, Response } from 'express';
import { storeUseCases } from '../useCases/store.useCases';

export const storeController = {
  listProducts: async (_req: Request, res: Response) => {
    res.json(await storeUseCases.listProducts());
  },

  createOrder: async (req: Request, res: Response) => {
    const { customerName, customerPhone, address, lat, lng, note, paymentMethod, items } = req.body;
    res.status(201).json(
      await storeUseCases.createOrder({
        customerName,
        customerPhone,
        address,
        lat,
        lng,
        note,
        paymentMethod,
        items,
      }),
    );
  },
};
