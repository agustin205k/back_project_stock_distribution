import type { Request, Response } from 'express';
import { zoneUseCases } from '../useCases/zone.useCases';

export const zoneController = {
  list: async (_req: Request, res: Response) => {
    res.json(await zoneUseCases.list());
  },

  saveForMunicipality: async (req: Request, res: Response) => {
    // Solo los campos que llegaron, para no pisar los demás con undefined.
    const settings = Object.fromEntries(
      ['deliveryDays', 'color', 'active']
        .filter((key) => req.body[key] !== undefined)
        .map((key) => [key, req.body[key]]),
    );
    res.json(await zoneUseCases.saveForMunicipality(String(req.params.code), settings));
  },

  remove: async (req: Request, res: Response) => {
    await zoneUseCases.remove(String(req.params.id));
    res.status(204).send();
  },
};
