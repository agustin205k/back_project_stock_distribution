import type { Request, Response } from 'express';
import { reportUseCases } from '../useCases/report.useCases';

export const reportController = {
  getDaily: async (_req: Request, res: Response) => {
    res.json(await reportUseCases.getDaily());
  },
};
