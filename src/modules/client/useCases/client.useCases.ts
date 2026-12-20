import { ConflictError, NotFoundError } from '../../../shared/errors/app.error';
import {
  findDepartmentCode,
  findMunicipalityByCode,
  findMunicipalityCode,
} from '../../department/helpers/department.helpers';
import { clientService, type ClientData } from '../services/client.service';
import { zoneService } from '../services/zone.service';
import { clientAccountUseCases } from './clientAccount.useCases';

const hasPoint = (data: Partial<ClientData>) =>
  typeof data.lat === 'number' && typeof data.lng === 'number';

/**
 * Completa municipio, departamento y zona de reparto.
 *
 * - Si se quita la ubicación (lat o lng en null) se borran las dos coordenadas.
 * - El municipio es el que se manda; si no se manda pero cambia la ubicación, el del punto.
 * - El departamento sale del municipio, o de la ubicación si no hay municipio.
 * - La zona es la configuración de reparto del municipio (se crea si no existe).
 */
async function withArea<T extends Partial<ClientData>>(input: T): Promise<T> {
  const changesPoint = 'lat' in input || 'lng' in input;
  if (!changesPoint && !('municipality' in input)) return input;

  const data = { ...input };
  if (changesPoint && !hasPoint(data)) {
    data.lat = null;
    data.lng = null;
  }

  const code = 'municipality' in input ? input.municipality : findMunicipalityCode(data.lat, data.lng);
  const municipality = findMunicipalityByCode(code);
  data.municipality = municipality?.code ?? null;
  data.department = municipality?.department ?? findDepartmentCode(data.lat, data.lng);
  data.zone = municipality ? (await zoneService.saveForMunicipality(municipality))?._id ?? null : null;
  return data;
}

export const clientUseCases = {
  list: () => clientService.list(),

  async create(data: ClientData) {
    return clientService.create(await withArea(data));
  },

  async getById(id: string) {
    const client = await clientService.findById(id);
    if (!client) {
      throw new NotFoundError('Cliente no encontrado');
    }
    return client;
  },

  async update(id: string, data: Partial<ClientData>) {
    const client = await clientService.update(id, await withArea(data));
    if (!client) {
      throw new NotFoundError('Cliente no encontrado');
    }
    return client;
  },

  async remove(id: string) {
    if ((await clientAccountUseCases.getBalance(id)) !== 0) {
      throw new ConflictError('No se puede borrar: el cliente tiene saldo en su cuenta corriente');
    }
    const client = await clientService.remove(id);
    if (!client) {
      throw new NotFoundError('Cliente no encontrado');
    }
    return client;
  },
};
