import { inventoryService, type MovementData } from '../services/inventory.service';

export const inventoryUseCases = {
  list: () => inventoryService.list(),
  create: (data: MovementData) => inventoryService.create(data),
};
