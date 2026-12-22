
import {
  type Product,
  ProductModel,
  type ProductDocument,
} from "../models/product.model";
import { escapeRegExp } from "../../../shared/utils/text.util";

const productsServices = {
  create: async (product: Product): Promise<ProductDocument> => {
    return await ProductModel.create(product);
  },

  getById: async (id: string): Promise<ProductDocument | null> => {
    return await ProductModel.findById(id);
  },

  findByName: async (
    name: string,
  ): Promise<ProductDocument | null> => {
    return await ProductModel.findOne({
      name: { $regex: `^${escapeRegExp(String(name).trim())}$`, $options: "i" },
    });
  },

  update: async (
    id: string,
    product: Partial<Product>,
  ): Promise<ProductDocument | null> => {
    const { asset, ...fields } = product;
    // El body llega como texto: un asset vacío significa "sin asset".
    const assetRaw = asset as string | undefined;
    const update: Record<string, unknown> = {};

    if (assetRaw === "") {
      if (Object.keys(fields).length > 0) {
        update.$set = fields;
      }
      // Sin asset fijo: se borra y el front vuelve a deducirlo del nombre.
      update.$unset = { asset: "" };
    } else if (assetRaw !== undefined) {
      update.$set = { ...fields, asset: assetRaw };
    } else if (Object.keys(fields).length > 0) {
      update.$set = fields;
    }

    if (Object.keys(update).length === 0) {
      return await productsServices.getById(id);
    }

    return await ProductModel.findByIdAndUpdate(id, update, {
      returnDocument: "after",
      runValidators: true,
    });
  },

  removeImage: async (id: string): Promise<ProductDocument | null> => {
    return await ProductModel.findByIdAndUpdate(
      id,
      { $unset: { imageUrl: "", imagePublicId: "" } },
      { returnDocument: "after" },
    );
  },

  list: async (): Promise<ProductDocument[]> => {
    return await ProductModel.find();
  },

  listActive: async (): Promise<ProductDocument[]> => {
    return await ProductModel.find({ active: true }).sort({ name: 1 });
  },

  deleteById: async (id: string): Promise<ProductDocument | null> => {
    return await ProductModel.findByIdAndDelete(id);
  },
};

export { productsServices };
