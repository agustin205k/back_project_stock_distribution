import type { Request, Response } from 'express';
import type { AuthenticatedUser } from '../../../middleware/jwt.middleware';
import { BadRequestError } from '../../../shared/errors/app.error';
import { parseClientIds } from '../helpers/clientStatus.helpers';
import { deliveryUseCases } from '../useCases/delivery.useCases';
import { deliveryOrderUseCases } from '../useCases/deliveryOrder.useCases';

export const deliveryController = {
  list: async (req: Request, res: Response) => {
    res.json(await deliveryUseCases.list(req.user as unknown as AuthenticatedUser));
  },

  get: async (req: Request, res: Response) => {
    res.json(await deliveryUseCases.getById(String(req.params.id), req.user as unknown as AuthenticatedUser));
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
    res.json(await deliveryUseCases.listStops(String(req.params.id), req.user as unknown as AuthenticatedUser));
  },

  createStop: async (req: Request, res: Response) => {
    res.status(201).json(
      await deliveryUseCases.createStop(
        // Solo se toma el cliente: el estado, el orden y el pedido no los define quien agrega la parada.
        { client: req.body.client, delivery: String(req.params.id) },
        req.user as unknown as AuthenticatedUser,
      ),
    );
  },

  addOrder: async (req: Request, res: Response) => {
    res
      .status(201)
      .json(await deliveryOrderUseCases.addOrder(String(req.params.id), String(req.body.order)));
  },

  updateStopStatus: async (req: Request, res: Response) => {
    res.json(
      await deliveryUseCases.updateStopStatus(
        String(req.params.id),
        req.body.status,
        req.user as unknown as AuthenticatedUser,
      ),
    );
  },

  addPosition: async (req: Request, res: Response) => {
    const { lat, lng, speed } = req.body as { lat: number; lng: number; speed?: number | null };
    const normalizedSpeed = speed === undefined ? null : speed;
    res.status(201).json(
      await deliveryUseCases.addPosition(
        String(req.params.id),
        req.user as unknown as AuthenticatedUser,
        lat,
        lng,
        normalizedSpeed,
      ),
    );
  },

  listPositions: async (req: Request, res: Response) => {
    const raw = Number(req.query.limit);
    const limit = Number.isFinite(raw) && raw > 0 ? Math.min(Math.floor(raw), 2000) : 500;
    res.json(
      await deliveryUseCases.listPositions(String(req.params.id), req.user as unknown as AuthenticatedUser, limit),
    );
  },

  listPreviousVisits: async (req: Request, res: Response) => {
    const clientIds = parseClientIds(req.query.clients);
    if (clientIds === null) {
      throw new BadRequestError('Lista de clientes inválida');
    }
    res.json(
      await deliveryUseCases.listPreviousVisits(
        String(req.params.id),
        req.user as unknown as AuthenticatedUser,
        clientIds,
      ),
    );
  },

  listClientOrders: async (req: Request, res: Response) => {
    const clientIds = parseClientIds(req.query.clients);
    if (clientIds === null) {
      throw new BadRequestError('Lista de clientes inválida');
    }
    res.json(
      await deliveryUseCases.listClientOrders(
        String(req.params.id),
        req.user as unknown as AuthenticatedUser,
        clientIds,
      ),
    );
  },

  getLatestPosition: async (req: Request, res: Response) => {
    res.json(await deliveryUseCases.getLatestPosition(String(req.params.id), req.user as unknown as AuthenticatedUser));
  },
};
