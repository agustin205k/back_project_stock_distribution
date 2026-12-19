import { ConflictError, NotFoundError } from '../../../shared/errors/app.error';
import {
  deleteImage,
  saveWithImage,
  type ImageFile,
} from '../../../shared/services/image.service';
import { pickProductFields, priceChanged } from '../helpers/product.helpers';
import { productService, type ProductData } from '../services/product.service';

/** Carpeta de Cloudinary de las imágenes de productos. */
const IMAGE_SECTION = 'products';

export interface ProductImageChange {
  /** Imagen nueva: reemplaza la actual. */
  file?: ImageFile;
  /** Quita la imagen actual (se ignora si viene `file`). */
  removeImage?: boolean;
}

async function ensureUniqueName(name: string | undefined, excludeId?: string) {
  if (!name) return;
  const existing = await productService.findByName(name, excludeId);
  if (existing) {
    throw new ConflictError(`Ya existe un producto llamado "${existing.name}"`);
  }
}

export const productUseCases = {
  /**
   * Crea el producto. La imagen se sube recién cuando los datos ya pasaron las
   * comprobaciones, y si el guardado falla se borra de Cloudinary.
   */
  async create(body: Record<string, unknown>, changedBy?: string, file?: ImageFile) {
    const data = pickProductFields(body) as ProductData;
    await ensureUniqueName(data.name);

    return saveWithImage(file, IMAGE_SECTION, (image) =>
      productService.create({
        ...data,
        image: image ?? null,
        priceHistory: [
          { price: data.price, previousPrice: null, changedAt: new Date(), changedBy },
        ],
      }),
    );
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

  /**
   * Edita el producto. Si cambia el precio, lo registra en el historial.
   * Si se reemplaza o se quita la imagen, la anterior se borra de Cloudinary
   * después de guardar; si el guardado falla, se borra la nueva.
   */
  async update(
    id: string,
    body: Record<string, unknown>,
    changedBy?: string,
    imageChange: ProductImageChange = {},
  ) {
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

    const changesImage = Boolean(imageChange.file) || imageChange.removeImage === true;

    const product = await saveWithImage(imageChange.file, IMAGE_SECTION, async (image) => {
      const changes = changesImage ? { ...data, image: image ?? null } : data;
      const updated = await productService.update(id, changes, priceChange);
      if (!updated) {
        throw new NotFoundError('Producto no encontrado');
      }
      return updated;
    });

    const previousId = current.image?.publicId;
    if (changesImage && previousId && previousId !== product.image?.publicId) {
      await deleteImage(previousId);
    }
    return product;
  },

  /** Cambio rápido de precio. */
  updatePrice(id: string, price: number, changedBy?: string) {
    return this.update(id, { price }, changedBy);
  },

  /** Elimina el producto y después su imagen de Cloudinary. */
  async remove(id: string) {
    const product = await productService.remove(id);
    if (!product) {
      throw new NotFoundError('Producto no encontrado');
    }
    await deleteImage(product.image?.publicId);
    return product;
  },
};
