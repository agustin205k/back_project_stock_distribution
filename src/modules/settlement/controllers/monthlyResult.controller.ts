import type { Request, Response } from 'express';
import { monthlyResultUseCases } from '../useCases/monthlyResult.useCases';

export const monthlyResultController = {
  get: async (req: Request, res: Response) => {
    const month = req.query.month ? String(req.query.month) : undefined;
    res.json(await monthlyResultUseCases.get(month));
  },
};
