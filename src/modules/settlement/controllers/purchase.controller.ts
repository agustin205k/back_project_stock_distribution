import type { Request, Response } from 'express';
import { purchaseUseCases } from '../useCases/purchase.useCases';

export const purchaseController = {
  list: async (req: Request, res: Response) => {
    const supplier = req.query.supplier ? String(req.query.supplier) : undefined;
    res.json(await purchaseUseCases.list(supplier));
  },

  get: async (req: Request, res: Response) => {
    res.json(await purchaseUseCases.getById(String(req.params.id)));
  },

  create: async (req: Request, res: Response) => {
    const { supplier, items, invoiceNumber, notes } = req.body;
    res
      .status(201)
      .json(
        await purchaseUseCases.create(
          { supplier, items, invoiceNumber, notes },
          res.locals.user.id,
        ),
      );
  },
};
