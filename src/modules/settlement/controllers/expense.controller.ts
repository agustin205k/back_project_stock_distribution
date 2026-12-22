import type { Request, Response } from 'express';
import { expenseUseCases } from '../useCases/expense.useCases';

export const expenseController = {
  list: async (req: Request, res: Response) => {
    const month = req.query.month ? String(req.query.month) : undefined;
    res.json(await expenseUseCases.listByMonth(month));
  },

  create: async (req: Request, res: Response) => {
    const { category, description, amountCents, paymentMethod } = req.body;
    res.status(201).json(
      await expenseUseCases.create({
        category,
        description,
        amountCents,
        paymentMethod,
        recordedBy: res.locals.user.id,
      }),
    );
  },

  cancel: async (req: Request, res: Response) => {
    res.json(await expenseUseCases.cancel(String(req.params.id), res.locals.user.id));
  },
};
