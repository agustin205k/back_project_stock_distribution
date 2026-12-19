import { SupplierModel } from '../models/supplier.model';

export interface SupplierData {
  name: string;
  contactName?: string;
  phone?: string;
  email?: string;
  address?: string;
  productsSupplied?: string[];
  isActive?: boolean;
}

export const supplierService = {
  create: (data: SupplierData) => SupplierModel.create(data),
  list: () => SupplierModel.find().sort({ name: 1 }),
  findById: (id: string) => SupplierModel.findById(id),

  /** Busca por nombre sin distinguir mayúsculas, excluyendo `excludeId`. */
  findByName: (name: string, excludeId?: string) =>
    SupplierModel.findOne({
      name: name.trim(),
      ...(excludeId ? { _id: { $ne: excludeId } } : {}),
    }).collation({ locale: 'es', strength: 2 }),

  update: (id: string, data: Partial<SupplierData>) =>
    SupplierModel.findByIdAndUpdate(id, { $set: data }, { returnDocument: 'after', runValidators: true }),
};
