import type { Request, Response } from 'express';
import { clientAccountUseCases } from '../useCases/clientAccount.useCases';

export const clientAccountController = {
  list: async (_req: Request, res: Response) => {
    res.json(await clientAccountUseCases.listAccounts());
  },

  get: async (req: Request, res: Response) => {
    res.json(await clientAccountUseCases.getAccount(String(req.params.id)));
  },

  registerMovement: async (req: Request, res: Response) => {
    const { type, amount, paymentMethod, note } = req.body;
    res.status(201).json(
      await clientAccountUseCases.registerMovement({
        client: String(req.params.id),
        type,
        amount,
        // El medio de pago solo tiene sentido en un pago.
        paymentMethod: type === 'pago' ? paymentMethod : undefined,
        note,
        recordedBy: req.user!.id,
      }),
    );
  },
};
