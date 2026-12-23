import type { PaymentMethod } from '../../../shared/enums/paymentMethod.enum';
import { BadRequestError } from '../../../shared/errors/app.error';
import { productsServices } from '../../product/services/product.service';
import { orderUseCases } from '../../order/useCases/order.useCases';

export interface StoreOrderInput {
  customerName: string;
  customerPhone: string;
  address: string;
  lat?: number;
  lng?: number;
  note?: string;
  paymentMethod: PaymentMethod;
  items: Array<{ product: string; quantity: number }>;
}

export const storeUseCases = {
  async listProducts() {
    const products = await productsServices.listActive();
    return products
      .filter(({ price }) => price > 0)
      .map(({ _id, name, price, asset, imageUrl }) => ({ _id, name, price, asset, imageUrl }));
  },

  async createOrder({ items, paymentMethod, note, ...customer }: StoreOrderInput) {
    const products = await Promise.all(items.map((item) => productsServices.getById(item.product)));
    if (products.some((product) => product?.price === 0)) {
      throw new BadRequestError('Uno de los productos no está disponible');
    }
    const order = await orderUseCases.create({
      items,
      paymentMethod,
      note,
      customer: { ...customer, origin: 'TIENDA_WEB' },
    });
    return { message: 'Pedido recibido', total: order.total };
  },
};
