import { BadRequestError } from '../../../shared/errors/app.error';
import { OrderStatus } from '../../../shared/enums/orderStatus.enum';
import { PaymentMethod } from '../../../shared/enums/paymentMethod.enum';
import { Product } from '../../product/models/product.model';
import { Order } from '../models/order.model';

export interface PublicOrderItemInput {
  product: string;
  quantity: number;
}

export interface PublicOrderInput {
  customerName: string;
  customerPhone?: string;
  address?: string;
  lat?: number;
  lng?: number;
  note?: string;
  paymentMethod?: PaymentMethod;
  items: PublicOrderItemInput[];
}

export const storeOrderService = {
  async createPublicOrder(input: PublicOrderInput) {
    const items = input.items ?? [];
    if (items.length === 0) {
      throw new BadRequestError('El pedido debe tener al menos un producto');
    }

    const ids = items.map((item) => item.product);
    const products = await Product.find({
      _id: { $in: ids },
      active: true,
      visibleInStore: true,
    });

    const productMap = new Map(products.map((product) => [String(product._id), product]));

    const orderItems = items.map((item) => {
      const product = productMap.get(String(item.product));
      if (!product) {
        throw new BadRequestError('Uno de los productos no está disponible');
      }

      const quantity = Number(item.quantity);
      if (!Number.isInteger(quantity) || quantity < 1) {
        throw new BadRequestError('Cantidad inválida');
      }
      if (product.stock > 0 && quantity > product.stock) {
        throw new BadRequestError(`Stock insuficiente para ${product.name}`);
      }

      return {
        product: product._id,
        name: product.name,
        quantity,
        price: product.price,
      };
    });

    const total = orderItems.reduce((sum, item) => sum + item.price * item.quantity, 0);

    return Order.create({
      customerName: input.customerName,
      customerPhone: input.customerPhone,
      address: input.address,
      lat: input.lat,
      lng: input.lng,
      note: input.note,
      paymentMethod: input.paymentMethod ?? PaymentMethod.EFECTIVO,
      items: orderItems,
      total,
      status: OrderStatus.PENDIENTE,
      origin: 'TIENDA_WEB',
    });
  },
};
