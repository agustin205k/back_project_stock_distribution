import type { Request, Response } from 'express';
import { supplierAccountUseCases } from '../useCases/supplierAccount.useCases';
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

  getAccount: async (req: Request, res: Response) => {
    res.json(await supplierAccountUseCases.getAccount(String(req.params.id)));
  },

  registerPayment: async (req: Request, res: Response) => {
    const { amountCents, paymentMethod, notes } = req.body;
    res
      .status(201)
      .json(
        await supplierAccountUseCases.registerPayment(
          String(req.params.id),
          { amountCents, paymentMethod, notes },
          res.locals.user.id,
        ),
      );
  },

  update: async (req: Request, res: Response) => {
    res.json(await supplierUseCases.update(String(req.params.id), req.body));
  },
};
