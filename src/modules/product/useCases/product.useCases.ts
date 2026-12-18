import { ConflictError, NotFoundError } from '../../../shared/errors/app.error';
import { pickProductFields, priceChanged } from '../helpers/product.helpers';
import { productService, type ProductData } from '../services/product.service';

async function ensureUniqueName(name: string | undefined, excludeId?: string) {
  if (!name) return;
  const existing = await productService.findByName(name, excludeId);
  if (existing) {
    throw new ConflictError(`Ya existe un producto llamado "${existing.name}"`);
  }
}

export const productUseCases = {
  async create(body: Record<string, unknown>, changedBy?: string) {
    const data = pickProductFields(body) as ProductData;
    await ensureUniqueName(data.name);
    return productService.create({
      ...data,
      priceHistory: [
        { price: data.price, previousPrice: null, changedAt: new Date(), changedBy },
      ],
    });
  },

  list: () => productService.list(),
  listPublic: () => productService.listPublic(),

  async getById(id: string) {
    const product = await productService.findById(id);
    if (!product) {
      throw new NotFoundError('Producto no encontrado');
    }
    return product;
  },

  /** Edita el producto. Si cambia el precio, lo registra en el historial. */
  async update(id: string, body: Record<string, unknown>, changedBy?: string) {
    const current = await this.getById(id);
    const data: Partial<ProductData> = pickProductFields(body);
    await ensureUniqueName(data.name, id);

    const priceChange = priceChanged(current.price, data.price)
      ? {
          price: data.price as number,
          previousPrice: current.price,
          changedAt: new Date(),
          changedBy,
        }
      : undefined;

    const product = await productService.update(id, data, priceChange);
    if (!product) {
      throw new NotFoundError('Producto no encontrado');
    }
    return product;
  },

  /** Cambio rápido de precio. */
  updatePrice(id: string, price: number, changedBy?: string) {
    return this.update(id, { price }, changedBy);
  },

  async remove(id: string) {
    const product = await productService.remove(id);
    if (!product) {
      throw new NotFoundError('Producto no encontrado');
    }
    return product;
  },
};
