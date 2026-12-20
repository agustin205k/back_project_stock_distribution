import { BadRequestError } from '../../../shared/errors/app.error';
import { Product } from '../../product/models/product.model';
import type { OrderItem } from '../models/order.model';

/**
 * Copia en cada ítem el nombre actual del producto. Así el pedido o la venta
 * sigue mostrando qué se vendió aunque el producto se borre más adelante.
 */
export async function withProductNames(items: OrderItem[]): Promise<OrderItem[]> {
  const ids = [...new Set(items.map((item) => String(item.product)))];
  const products = await Product.find({ _id: { $in: ids } }).select('name').lean();
  const names = new Map(products.map((product) => [String(product._id), product.name]));

  return items.map((item) => {
    const name = names.get(String(item.product));
    if (!name) {
      throw new BadRequestError('Uno de los productos no existe');
    }
    return { ...item, name };
  });
}
