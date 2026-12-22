import type { Request, Response } from 'express';
import { transferAliasUseCases } from '../useCases/transferAlias.useCases';

export const transferAliasController = {
  list: async (_req: Request, res: Response) => {
    res.json(await transferAliasUseCases.list());
  },

  create: async (req: Request, res: Response) => {
    const { alias, holder } = req.body;
    res.status(201).json(await transferAliasUseCases.create(alias, holder, res.locals.user.id));
  },

  deactivate: async (req: Request, res: Response) => {
    res.json(await transferAliasUseCases.deactivate(String(req.params.id)));
  },

  income: async (req: Request, res: Response) => {
    res.json(await transferAliasUseCases.income(String(req.query.from), String(req.query.to)));
  },
};
