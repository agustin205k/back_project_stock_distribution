import { OrderStatus } from '../../../shared/enums/orderStatus.enum';
import type { PaymentMethod } from '../../../shared/enums/paymentMethod.enum';
import { BadRequestError, ConflictError, NotFoundError } from '../../../shared/errors/app.error';
import { clientsServices } from '../../client/services/client.service';
import { productsServices } from '../../product/services/product.service';
import type { OrderItem } from '../models/order.model';
import { orderService, type OrderCustomer } from '../services/order.service';

export interface CreateOrderInput {
  client?: string | null;
  items: Array<{ product: string; quantity: number }>;
  paymentMethod: PaymentMethod;
  note?: string;
  customer?: OrderCustomer;
}

const NEXT_STATUSES: Record<OrderStatus, OrderStatus[]> = {
  [OrderStatus.PENDIENTE]: [OrderStatus.CONFIRMADO, OrderStatus.ANULADO],
  [OrderStatus.CONFIRMADO]: [OrderStatus.ENTREGADO, OrderStatus.ANULADO],
  [OrderStatus.ENTREGADO]: [],
  [OrderStatus.ANULADO]: [],
};

export const orderUseCases = {
  list: () => orderService.list(),

  /** El precio sale siempre de la base: el del producto o el especial del cliente. */
  async create(input: CreateOrderInput) {
    if (new Set(input.items.map((item) => item.product)).size !== input.items.length) {
      throw new BadRequestError('Hay un producto repetido en el pedido');
    }
    const client = input.client ? await clientsServices.getById(input.client) : null;
    if (input.client && !client) {
      throw new NotFoundError('Cliente no encontrado');
    }

    const items: OrderItem[] = await Promise.all(
      input.items.map(async ({ product: id, quantity }) => {
        const product = await productsServices.getById(id);
        if (!product?.active) {
          throw new BadRequestError('Uno de los productos no está disponible');
        }
        const price = client?.specialPrices.get(id) ?? product.price;
        return { product: product._id, name: product.name, quantity, price };
      }),
    );

    return orderService.create({
      client: client?._id ?? null,
      items,
      total: items.reduce((sum, item) => sum + item.price * item.quantity, 0),
      paymentMethod: input.paymentMethod,
      note: input.note,
      ...input.customer,
    });
  },

  async changeStatus(id: string, status: OrderStatus) {
    const order = await orderService.findById(id);
    if (!order) {
      throw new NotFoundError('Pedido no encontrado');
    }
    const updated = NEXT_STATUSES[order.status].includes(status)
      ? await orderService.changeStatus(id, order.status, status)
      : null;
    if (!updated) {
      throw new ConflictError('El pedido ya cambió de estado. Actualizá la pantalla.');
    }
    return updated;
  },
};
