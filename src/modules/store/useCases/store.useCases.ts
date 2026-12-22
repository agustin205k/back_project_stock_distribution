import type { PaymentMethod } from '../../../shared/enums/paymentMethod.enum';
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

/** Tienda pública: la usan los clientes sin iniciar sesión. */
export const storeUseCases = {
  /** Solo lo que se muestra: nunca el documento entero. */
  async listProducts() {
    const products = await productsServices.listActive();
    return products.map(({ _id, name, price, asset, imageUrl }) => ({
      _id,
      name,
      price,
      asset,
      imageUrl,
    }));
  },

  /** No devuelve el pedido guardado: del otro lado puede haber cualquiera. */
  async createOrder({ items, paymentMethod, note, ...customer }: StoreOrderInput) {
    const order = await orderUseCases.create({
      items,
      paymentMethod,
      note,
      customer: { ...customer, origin: 'TIENDA_WEB' },
    });
    return { message: 'Pedido recibido', total: order.total };
  },
};
