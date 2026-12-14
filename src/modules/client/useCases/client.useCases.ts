import { NotFoundError } from '../../../shared/errors/app.error';
import { clientService, type ClientData } from '../services/client.service';

export const clientUseCases = {
  create: (data: ClientData) => clientService.create(data),
  list: () => clientService.list(),

  async getById(id: string) {
    const client = await clientService.findById(id);
    if (!client) {
      throw new NotFoundError('Cliente no encontrado');
    }
    return client;
  },

  async update(id: string, data: Partial<ClientData>) {
    const client = await clientService.update(id, data);
    if (!client) {
      throw new NotFoundError('Cliente no encontrado');
    }
    return client;
  },

  async remove(id: string) {
    const client = await clientService.remove(id);
    if (!client) {
      throw new NotFoundError('Cliente no encontrado');
    }
    return client;
  },
};
