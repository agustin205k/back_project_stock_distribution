
import { type Request, type Response } from "express";
import { productUseCases } from "../useCases/product.useCases";
import { type Product } from "../models/product.model";

type ProductBody = Record<string, unknown>;

// El cliente nunca debe enviar estos campos por JSON: los genera el backend.
function cleanBody(body: ProductBody): ProductBody {
  const { imageUrl, imagePublicId, ...rest } = body;
  void imageUrl;
  void imagePublicId;
  return rest;
}

function removeImageFlag(body: ProductBody): boolean {
  return body.removeImage === true || body.removeImage === "true";
}

// Id mal escrito o datos que no pasan la validación del modelo.
function isInvalidData(error: unknown): boolean {
  return (
    error instanceof Error &&
    (error.name === "CastError" || error.name === "ValidationError")
  );
}

const productControllers = {
  list: async (_req: Request, res: Response) => {
    try {
      const foundProducts = await productUseCases.list();

      return res.status(200).json(foundProducts);
    } catch (error) {
      return res.status(500).json({
        message: "Error al obtener los productos",
      });
    }
  },

  create: async (req: Request, res: Response) => {
    try {
      const product = cleanBody(req.body as ProductBody) as ProductBody;
      delete product.removeImage;

      const createdProduct = await productUseCases.create(
        product as unknown as Product,
        req.file ? { buffer: req.file.buffer } : undefined,
      );

      return res.status(201).json({
        message: "Producto creado con éxito",
        product: createdProduct,
      });
    } catch (error) {
      if (error instanceof Error) {
        if (error.message === "PRODUCTO-ALREADY-EXISTS") {
          return res.status(400).json({
            message: "El producto ya existe",
          });
        }

        if (error.message.startsWith("CLOUDINARY-")) {
          return res.status(500).json({
            message: "No se pudo subir la imagen",
          });
        }
      }

      if (isInvalidData(error)) {
        return res.status(400).json({
          message: "Los datos del producto no son válidos",
        });
      }

      return res.status(500).json({
        message: "Producto no creado",
      });
    }
  },

  getById: async (req: Request, res: Response) => {
    try {
      const id = req.params.id as string;

      const foundProduct = await productUseCases.getById(id);

      return res.status(200).json(foundProduct);
    } catch (error) {
      if (error instanceof Error) {
        if (error.message === "PRODUCTO-NOT-FOUND") {
          return res.status(404).json({
            message: "Producto no encontrado",
          });
        }
      }

      if (isInvalidData(error)) {
        return res.status(400).json({
          message: "Los datos del producto no son válidos",
        });
      }

      return res.status(500).json({
        message: "Error al obtener el producto",
      });
    }
  },

  update: async (req: Request, res: Response) => {
    try {
      const idToUpdate = req.params.id as string;
      const body = cleanBody(req.body as ProductBody);
      const removeImage = removeImageFlag(req.body as ProductBody);
      delete body.removeImage;

      const updatedProduct = await productUseCases.update(
        idToUpdate,
        body as Partial<Product>,
        req.file ? { buffer: req.file.buffer } : undefined,
        removeImage,
      );

      return res.status(200).json({
        message: "Producto actualizado con éxito",
        product: updatedProduct,
      });
    } catch (error) {
      if (error instanceof Error) {
        if (error.message === "PRODUCTO-NOT-FOUND") {
          return res.status(404).json({
            message: "Producto no encontrado",
          });
        }

        if (error.message === "PRODUCTO-ALREADY-EXISTS") {
          return res.status(400).json({
            message: "Ya existe un producto con ese nombre",
          });
        }

        if (error.message.startsWith("CLOUDINARY-")) {
          return res.status(500).json({
            message: "No se pudo subir la imagen",
          });
        }
      }

      if (isInvalidData(error)) {
        return res.status(400).json({
          message: "Los datos del producto no son válidos",
        });
      }

      return res.status(500).json({
        message: "Producto no actualizado",
      });
    }
  },

  delete: async (req: Request, res: Response) => {
    try {
      const idToDelete = req.params.id as string;

      const deletedProduct = await productUseCases.delete(idToDelete);

      return res.status(200).json({
        message: "Producto eliminado correctamente",
        product: deletedProduct,
      });
    } catch (error) {
      if (error instanceof Error) {
        if (error.message === "PRODUCTO-NOT-FOUND") {
          return res.status(404).json({
            message: "Producto no encontrado",
          });
        }
      }

      if (isInvalidData(error)) {
        return res.status(400).json({
          message: "Los datos del producto no son válidos",
        });
      }

      return res.status(500).json({
        message: "Producto no eliminado",
      });
    }
  },
};

export { productControllers };
