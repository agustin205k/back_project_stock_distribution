import { BadRequestError, NotFoundError } from '../../../shared/errors/app.error';
import { productsServices } from '../../product/services/product.service';
import {
  hasRepeatedArticles,
  itemSubtotalCents,
  purchaseTotalCents,
  type PurchaseItem,
  type PurchaseItemInput,
} from '../helpers/purchase.helpers';
import { purchaseService } from '../services/purchase.service';
import { supplierMovementService } from '../services/supplierMovement.service';
import { supplierUseCases } from './supplier.useCases';

export interface CreatePurchaseInput {
  supplier: string;
  items: PurchaseItemInput[];
  invoiceNumber?: string;
  notes?: string;
}

/** Busca el producto comprado. Devuelve null si el artículo no existe. */
function findArticle({ article }: PurchaseItemInput) {
  return productsServices.getById(article);
}

export const purchaseUseCases = {
  list: (supplier?: string) => purchaseService.list(supplier),

  async getById(id: string) {
    const purchase = await purchaseService.findById(id);
    if (!purchase) {
      throw new NotFoundError('Compra no encontrada');
    }
    return purchase;
  },

  /**
   * Registra la compra y carga el total en la cuenta corriente del proveedor. Todo junto o nada.
   */
  async create({ supplier: supplierId, items, invoiceNumber, notes }: CreatePurchaseInput, recordedBy: string) {
    if (hasRepeatedArticles(items)) {
      throw new BadRequestError('Hay un artículo repetido en la compra');
    }
    const supplier = await supplierUseCases.getById(supplierId);
    if (!supplier.isActive) {
      throw new BadRequestError('El proveedor está inactivo');
    }

    return purchaseService.inTransaction(async () => {
      // En serie: MongoDB no admite operaciones en paralelo dentro de una transacción.
      const purchased: PurchaseItem[] = [];
      for (const { articleType, article, quantity, unitCostCents } of items) {
        const item = { articleType, article, quantity, unitCostCents };
        const updated = await findArticle(item);
        if (!updated) {
          throw new NotFoundError('Uno de los artículos de la compra no existe');
        }
        purchased.push({ ...item, name: updated.name, subtotalCents: itemSubtotalCents(item) });
      }

      const totalCents = purchaseTotalCents(purchased);
      const purchase = await purchaseService.create({
        supplier: supplierId,
        items: purchased,
        totalCents,
        invoiceNumber,
        notes,
        recordedBy,
      });

      await supplierMovementService.create({
        supplier: supplierId,
        type: 'cargo',
        amountCents: totalCents,
        purchase: purchase._id,
        notes: notes || 'Compra',
        recordedBy,
      });

      return purchase;
    });
  },
};
