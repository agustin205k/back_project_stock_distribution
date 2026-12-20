import type { Request, Response } from 'express';
import { inventoryUseCases } from '../useCases/inventory.useCases';

export const inventoryController = {
  list: async (_req: Request, res: Response) => {
    res.json(await inventoryUseCases.list());
  },

  create: async (req: Request, res: Response) => {
    const createdBy = req.user?.id;
    const { type, article, quantity, reason } = req.body;
    res.status(201).json(
      await inventoryUseCases.createProductMovement({
        type,
        article,
        quantity: Number(quantity),
        reason,
        createdBy,
      }),
    );
  },

  registerEmpty: async (req: Request, res: Response) => {
    res.json(
      await inventoryUseCases.registerEmpty(
        String(req.params.id),
        Number(req.body.quantity),
        req.body.reason,
        req.user?.id,
      ),
    );
  },

  fill: async (req: Request, res: Response) => {
    res
      .status(201)
      .json(
        await inventoryUseCases.fill(
          String(req.body.container),
          Number(req.body.quantity),
          req.user?.id,
        ),
      );
  },

  moveTruck: async (req: Request, res: Response) => {
    res.json(
      await inventoryUseCases.moveTruck(
        String(req.params.id),
        req.body.action,
        Number(req.body.quantity),
        req.user?.id,
        Number(req.body.empty ?? 0),
      ),
    );
  },
};
