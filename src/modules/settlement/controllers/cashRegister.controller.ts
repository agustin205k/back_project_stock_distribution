import type { Request, Response } from 'express';
import { cashRegisterUseCases } from '../useCases/cashRegister.useCases';

export const cashRegisterController = {
  list: async (_req: Request, res: Response) => {
    res.json(await cashRegisterUseCases.listClosed());
  },

  getCurrent: async (_req: Request, res: Response) => {
    res.json(await cashRegisterUseCases.getCurrent());
  },

  open: async (req: Request, res: Response) => {
    res
      .status(201)
      .json(await cashRegisterUseCases.open(req.body.openingCashCents, res.locals.user.id));
  },

  close: async (req: Request, res: Response) => {
    const { countedCashCents, notes } = req.body;
    res.json(
      await cashRegisterUseCases.close(
        String(req.params.id),
        { countedCashCents, notes },
        res.locals.user.id,
      ),
    );
  },
};
