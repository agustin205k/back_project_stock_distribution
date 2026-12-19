import { NotFoundError } from '../../../shared/errors/app.error';
import { containerService, type ContainerData } from '../services/container.service';

export const containerUseCases = {
  create: (data: ContainerData) => containerService.create(data),
  list: () => containerService.list(),

  async getById(id: string) {
    const container = await containerService.findById(id);
    if (!container) {
      throw new NotFoundError('Envase no encontrado');
    }
    return container;
  },

  async update(id: string, data: Partial<ContainerData>) {
    const container = await containerService.update(id, data);
    if (!container) {
      throw new NotFoundError('Envase no encontrado');
    }
    return container;
  },

  async remove(id: string) {
    const container = await containerService.remove(id);
    if (!container) {
      throw new NotFoundError('Envase no encontrado');
    }
    return container;
  },
};
