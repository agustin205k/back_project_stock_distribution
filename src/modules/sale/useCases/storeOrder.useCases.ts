import { storeOrderService, type PublicOrderInput } from '../services/storeOrder.service';

export const storeOrderUseCases = {
  createPublicOrder: (input: PublicOrderInput) => storeOrderService.createPublicOrder(input),
};
