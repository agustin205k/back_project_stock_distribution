import type { Request, Response } from 'express';
import { cashRegisterUseCases } from '../useCases/cashRegister.useCases';

export const cashRegisterController = {
  list: async (_req: Request, res: Response) => {
    res.json(await cashRegisterUseCases.list());
  },

  getCurrent: async (_req: Request, res: Response) => {
    res.json(await cashRegisterUseCases.getCurrent());
  },

  get: async (req: Request, res: Response) => {
    res.json(await cashRegisterUseCases.getById(String(req.params.id)));
  },

  open: async (req: Request, res: Response) => {
    const { delivery, openingCashCents } = req.body;
    res
      .status(201)
      .json(await cashRegisterUseCases.open(delivery, openingCashCents, req.user!.id));
  },

  close: async (req: Request, res: Response) => {
    const { countedCashCents, notes, returns } = req.body;
    res.json(
      await cashRegisterUseCases.close(
        String(req.params.id),
        { countedCashCents, notes, returns },
        req.user!.id,
      ),
    );
  },
};
