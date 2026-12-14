import { NotFoundError } from '../../../shared/errors/app.error';
import { productService, type ProductData } from '../services/product.service';

export const productUseCases = {
  create: (data: ProductData) => productService.create(data),
  list: () => productService.list(),
  listPublic: () => productService.listPublic(),

  async getById(id: string) {
    const product = await productService.findById(id);
    if (!product) {
      throw new NotFoundError('Producto no encontrado');
    }
    return product;
  },

  async update(id: string, data: Partial<ProductData>) {
    const product = await productService.update(id, data);
    if (!product) {
      throw new NotFoundError('Producto no encontrado');
    }
    return product;
  },

  async remove(id: string) {
    const product = await productService.remove(id);
    if (!product) {
      throw new NotFoundError('Producto no encontrado');
    }
    return product;
  },
};
