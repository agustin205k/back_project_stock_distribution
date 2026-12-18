import { ConflictError, NotFoundError } from '../../../shared/errors/app.error';
import { pickSupplierFields } from '../helpers/supplier.helpers';
import { supplierService, type SupplierData } from '../services/supplier.service';

async function ensureUniqueName(name: string | undefined, excludeId?: string) {
  if (!name) return;
  const existing = await supplierService.findByName(name, excludeId);
  if (existing) {
    throw new ConflictError(`Ya existe un proveedor llamado "${existing.name}"`);
  }
}

export const supplierUseCases = {
  list: () => supplierService.list(),

  async getById(id: string) {
    const supplier = await supplierService.findById(id);
    if (!supplier) {
      throw new NotFoundError('Proveedor no encontrado');
    }
    return supplier;
  },

  async create(body: Record<string, unknown>) {
    const data = pickSupplierFields(body) as SupplierData;
    await ensureUniqueName(data.name);
    return supplierService.create(data);
  },

  /** Edita el proveedor. Se da de baja con isActive: false para no perder su historial. */
  async update(id: string, body: Record<string, unknown>) {
    const data = pickSupplierFields(body);
    await ensureUniqueName(data.name, id);
    const supplier = await supplierService.update(id, data);
    if (!supplier) {
      throw new NotFoundError('Proveedor no encontrado');
    }
    return supplier;
  },
};
