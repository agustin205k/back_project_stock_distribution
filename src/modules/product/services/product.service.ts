
import {
  type Product,
  ProductModel,
  type ProductDocument,
} from "../models/product.model";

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
      name: { $regex: `^${name}$`, $options: "i" },
    });
  },

  update: async (
    id: string,
    product: Partial<Product>,
  ): Promise<ProductDocument | null> => {
    return await ProductModel.findByIdAndUpdate(id, product, {
      new: true,
      runValidators: true,
    });
  },

  removeImage: async (id: string): Promise<ProductDocument | null> => {
    return await ProductModel.findByIdAndUpdate(
      id,
      { $unset: { imageUrl: "", imagePublicId: "" } },
      { new: true },
    );
  },

  list: async (): Promise<ProductDocument[]> => {
    return await ProductModel.find();
  },

  deleteById: async (id: string): Promise<ProductDocument | null> => {
    return await ProductModel.findByIdAndDelete(id);
  },
};

export { productsServices };
