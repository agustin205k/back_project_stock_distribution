import { ConflictError, NotFoundError } from '../../../shared/errors/app.error';
import { clientService, type ClientData } from '../services/client.service';
import { zoneService } from '../services/zone.service';
import { clientAccountUseCases } from './clientAccount.useCases';

async function ensureZoneExists(zone: ClientData['zone']) {
  if (zone && !(await zoneService.findById(String(zone)))) {
    throw new NotFoundError('Zona no encontrada');
  }
}

export const clientUseCases = {
  list: () => clientService.list(),

  async create(data: ClientData) {
    await ensureZoneExists(data.zone);
    return clientService.create(data);
  },

  async getById(id: string) {
    const client = await clientService.findById(id);
    if (!client) {
      throw new NotFoundError('Cliente no encontrado');
    }
    return client;
  },

  async update(id: string, data: Partial<ClientData>) {
    await ensureZoneExists(data.zone);
    const client = await clientService.update(id, data);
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
