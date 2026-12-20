import { ConflictError, NotFoundError } from '../../../shared/errors/app.error';
import { findMunicipalityByCode } from '../../department/helpers/department.helpers';
import { clientService } from '../services/client.service';
import { zoneService, type ZoneSettings } from '../services/zone.service';

export const zoneUseCases = {
  list: () => zoneService.list(),

  /** Guarda los días de reparto (y color o estado) de un municipio. */
  async saveForMunicipality(code: string, settings: ZoneSettings) {
    const municipality = findMunicipalityByCode(code);
    if (!municipality) {
      throw new NotFoundError('Municipio no encontrado');
    }
    return zoneService.saveForMunicipality(municipality, settings);
  },

  async remove(id: string) {
    const clients = await clientService.countByZone(id);
    if (clients > 0) {
      throw new ConflictError(
        `No se puede borrar: la zona tiene ${clients} cliente${clients === 1 ? '' : 's'}. Pasalos a otra zona primero`,
      );
    }
    const zone = await zoneService.remove(id);
    if (!zone) {
      throw new NotFoundError('Zona no encontrada');
    }
    return zone;
  },
};
