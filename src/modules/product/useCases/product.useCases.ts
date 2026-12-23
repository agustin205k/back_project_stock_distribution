
import { type Product, type ProductDocument } from "../models/product.model";
import { productsServices } from "../services/product.service";
import { cloudinaryServices } from "../../../shared/services/cloudinary.service";

type ImageToUpload = { buffer: Buffer };

const productUseCases = {
  create: async (
    product: Product,
    image?: ImageToUpload,
  ): Promise<ProductDocument> => {
    if ((product.asset as string | undefined) === "") {
      delete product.asset;
    }

    const foundProduct = await productsServices.findByName(
      product.name,
    );

    if (foundProduct) {
      throw new Error("PRODUCTO-ALREADY-EXISTS");
    }

    if (!image) {
      return await productsServices.create(product);
    }

    const upload = await cloudinaryServices.uploadImage(image.buffer);

    try {
      return await productsServices.create({
        ...product,
        imageUrl: upload.secureUrl,
        imagePublicId: upload.publicId,
      });
    } catch (error) {
      await cloudinaryServices
        .removeImage(upload.publicId)
        .catch(() => undefined);
      throw error;
    }
  },

  update: async (
    id: string,
    product: Partial<Product>,
    image?: ImageToUpload,
    removeImage = false,
  ): Promise<ProductDocument> => {
    const foundProduct = await productsServices.getById(id);

    if (!foundProduct) {
      throw new Error("PRODUCTO-NOT-FOUND");
    }

    if (product.name) {
      const productWithSameName =
        await productsServices.findByName(product.name);

      if (
        productWithSameName &&
        productWithSameName._id.toString() !== id
      ) {
        throw new Error("PRODUCTO-ALREADY-EXISTS");
      }
    }

    const previousPublicId = foundProduct.imagePublicId;

    if (image) {
      const upload = await cloudinaryServices.uploadImage(image.buffer);

      let updatedProduct: ProductDocument | null;

      try {
        updatedProduct = await productsServices.update(id, {
          ...product,
          imageUrl: upload.secureUrl,
          imagePublicId: upload.publicId,
        });
      } catch (error) {
        await cloudinaryServices
          .removeImage(upload.publicId)
          .catch(() => undefined);
        throw error;
      }

      if (!updatedProduct) {
        await cloudinaryServices
          .removeImage(upload.publicId)
          .catch(() => undefined);
        throw new Error("PRODUCTO-NOT-FOUND");
      }

      if (previousPublicId && previousPublicId !== upload.publicId) {
        await cloudinaryServices
          .removeImage(previousPublicId)
          .catch((error) => {
            console.warn(
              "No se pudo eliminar la imagen anterior de Cloudinary:",
              previousPublicId,
              error instanceof Error ? error.message : "",
            );
          });
      }

      return updatedProduct;
    }

    if (removeImage && previousPublicId) {
      if (Object.keys(product).length) {
        await productsServices.update(id, product);
      }

      const withoutImage = await productsServices.removeImage(id);

      if (!withoutImage) {
        throw new Error("PRODUCTO-NOT-FOUND");
      }

      await cloudinaryServices.removeImage(previousPublicId).catch((error) => {
        console.warn(
          "No se pudo eliminar la imagen de Cloudinary:",
          previousPublicId,
          error instanceof Error ? error.message : "",
        );
      });

      return withoutImage;
    }

    const updatedProduct = await productsServices.update(id, product);

    if (!updatedProduct) {
      throw new Error("PRODUCTO-NOT-FOUND");
    }

    return updatedProduct;
  },

  removeImage: async (id: string): Promise<ProductDocument> => {
    const foundProduct = await productsServices.getById(id);

    if (!foundProduct) {
      throw new Error("PRODUCTO-NOT-FOUND");
    }

    const publicId = foundProduct.imagePublicId;

    const withoutImage = await productsServices.removeImage(id);

    if (!withoutImage) {
      throw new Error("PRODUCTO-NOT-FOUND");
    }

    if (publicId) {
      await cloudinaryServices.removeImage(publicId).catch((error) => {
        console.warn(
          "No se pudo eliminar la imagen de Cloudinary:",
          publicId,
          error instanceof Error ? error.message : "",
        );
      });
    }

    return withoutImage;
  },

  list: async () => {
    return await productsServices.list();
  },

  getById: async (id: string) => {
    const foundProduct = await productsServices.getById(id);

    if (!foundProduct) {
      throw new Error("PRODUCTO-NOT-FOUND");
    }

    return foundProduct;
  },

  delete: async (id: string): Promise<ProductDocument> => {
    const foundProduct = await productsServices.getById(id);

    if (!foundProduct) {
      throw new Error("PRODUCTO-NOT-FOUND");
    }

    const publicId = foundProduct.imagePublicId;

    const deletedProduct = await productsServices.deleteById(id);

    if (!deletedProduct) {
      throw new Error("PRODUCTO-NOT-FOUND");
    }

    if (publicId) {
      await cloudinaryServices.removeImage(publicId).catch((error) => {
        console.warn(
          "No se pudo eliminar la imagen de Cloudinary:",
          publicId,
          error instanceof Error ? error.message : "",
        );
      });
    }

    return deletedProduct;
  },
};

export { productUseCases };
