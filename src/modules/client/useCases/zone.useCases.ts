import { NotFoundError } from '../../../shared/errors/app.error';
import { zoneService, type ZoneData } from '../services/zone.service';

export const zoneUseCases = {
  create: (data: ZoneData) => zoneService.create(data),
  list: () => zoneService.list(),

  async getById(id: string) {
    const zone = await zoneService.findById(id);
    if (!zone) {
      throw new NotFoundError('Zona no encontrada');
    }
    return zone;
  },

  async update(id: string, data: Partial<ZoneData>) {
    const zone = await zoneService.update(id, data);
    if (!zone) {
      throw new NotFoundError('Zona no encontrada');
    }
    return zone;
  },

  async remove(id: string) {
    const zone = await zoneService.remove(id);
    if (!zone) {
      throw new NotFoundError('Zona no encontrada');
    }
    return zone;
  },
};
