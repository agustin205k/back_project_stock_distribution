import type { Request, Response } from 'express';
import type { AuthenticatedUser } from '../../../middleware/jwt.middleware';
import { deliveryUseCases } from '../useCases/delivery.useCases';

export const deliveryController = {
  list: async (req: Request, res: Response) => {
    res.json(await deliveryUseCases.list(req.user as unknown as AuthenticatedUser));
  },

  get: async (req: Request, res: Response) => {
    res.json(await deliveryUseCases.getById(String(req.params.id)));
  },

  create: async (req: Request, res: Response) => {
    res.status(201).json(await deliveryUseCases.create(req.body));
  },

  updateStatus: async (req: Request, res: Response) => {
    res.json(
      await deliveryUseCases.updateStatus(
        String(req.params.id),
        req.body.status,
        req.user as unknown as AuthenticatedUser,
      ),
    );
  },

  listStops: async (req: Request, res: Response) => {
    res.json(await deliveryUseCases.listStops(String(req.params.id)));
  },

  createStop: async (req: Request, res: Response) => {
    res.status(201).json(
      await deliveryUseCases.createStop({ ...req.body, delivery: String(req.params.id) }),
    );
  },

  updateStopStatus: async (req: Request, res: Response) => {
    res.json(await deliveryUseCases.updateStopStatus(String(req.params.id), req.body.status));
  },

  addPosition: async (req: Request, res: Response) => {
    const { lat, lng } = req.body as { lat: number; lng: number };
    res.status(201).json(await deliveryUseCases.addPosition(String(req.params.id), lat, lng));
  },

  listPositions: async (req: Request, res: Response) => {
    res.json(await deliveryUseCases.listPositions(String(req.params.id)));
  },
};
