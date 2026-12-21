import type { Request, Response } from 'express';
import { clientContainerUseCases } from '../useCases/clientContainer.useCases';

export const clientContainerController = {
  get: async (req: Request, res: Response) => {
    res.json(await clientContainerUseCases.get(String(req.params.id)));
  },

  registerVisit: async (req: Request, res: Response) => {
    const { stop, items } = req.body;
    res.status(201).json(
      await clientContainerUseCases.registerVisit({
        client: String(req.params.id),
        stop,
        items,
        recordedBy: req.user!.id,
      }),
    );
  },
};
