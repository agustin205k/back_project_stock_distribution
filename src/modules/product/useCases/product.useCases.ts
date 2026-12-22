
import { type Product, type ProductDocument } from "../models/product.model";
import { productsServices } from "../services/product.service";
import { cloudinaryServices } from "../../../shared/services/cloudinary.service";

// Mínimo que necesitamos del archivo subido (evita acoplar los useCases a Express).
type ImageToUpload = { buffer: Buffer };

const productUseCases = {
  create: async (
    product: Product,
    image?: ImageToUpload,
  ): Promise<ProductDocument> => {
    // Un asset vacío no es un asset: se descarta para que no truene el
    // enum del modelo (el front lo manda sólo cuando hay valor).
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

    // Primero la imagen: si falla, no se crea nada.
    const upload = await cloudinaryServices.uploadImage(image.buffer);

    try {
      return await productsServices.create({
        ...product,
        imageUrl: upload.secureUrl,
        imagePublicId: upload.publicId,
      });
    } catch (error) {
      // Si falla el alta en MongoDB, no dejamos la imagen huérfana.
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

    // Con imagen nueva: primero subir (si falla, se conserva la anterior),
    // luego guardar y recién entonces eliminar la anterior.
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
            // La imagen nueva ya quedó guardada: un fallo al borrar la
            // anterior sólo deja una huérfana en Cloudinary (no rompe datos).
            console.warn(
              "No se pudo eliminar la imagen anterior de Cloudinary:",
              previousPublicId,
              error instanceof Error ? error.message : "",
            );
          });
      }

      return updatedProduct;
    }

    // Quitar sólo la fotografía (flag en el body del PATCH).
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

    // Primero el documento: si Cloudinary falla, sólo queda una imagen
    // huérfana en la nube; el producto y sus datos quedan consistentes.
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
