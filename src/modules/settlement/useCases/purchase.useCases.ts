import { BadRequestError, NotFoundError } from '../../../shared/errors/app.error';
import { transactionRunner } from '../../../shared/utils/transaction.util';
import { inventoryService, supplyService } from '../../inventory/services/inventory.service';
import { containerService } from '../../product/services/container.service';
import { productService } from '../../product/services/product.service';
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
  notes?: string;
}

/** Suma lo comprado al stock que corresponde. Devuelve null si el artículo no existe. */
function addStock({ articleType, article, quantity }: PurchaseItemInput) {
  switch (articleType) {
    case 'product':
      return productService.addStock(article, quantity);
    case 'container':
      // Los envases se compran vacíos; pasan a llenos con el llenado.
      return containerService.moveStock(article, { emptyStock: quantity });
    case 'supply':
      return supplyService.adjustStock(article, quantity);
  }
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
   * Registra la compra, suma cada artículo al stock con su movimiento de inventario
   * y carga el total en la cuenta corriente del proveedor. Todo junto o nada.
   */
  async create({ supplier: supplierId, items, notes }: CreatePurchaseInput, recordedBy: string) {
    if (hasRepeatedArticles(items)) {
      throw new BadRequestError('Hay un artículo repetido en la compra');
    }
    const supplier = await supplierUseCases.getById(supplierId);
    if (!supplier.isActive) {
      throw new BadRequestError('El proveedor está inactivo');
    }

    return transactionRunner.run(async () => {
      // En serie: MongoDB no admite operaciones en paralelo dentro de una transacción.
      const purchased: PurchaseItem[] = [];
      for (const { articleType, article, quantity, unitCostCents } of items) {
        const item = { articleType, article, quantity, unitCostCents };
        const updated = await addStock(item);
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
        notes,
        recordedBy,
      });

      await inventoryService.createMany(
        purchased.map((item) => ({
          type: 'ingreso' as const,
          articleType: item.articleType,
          article: item.article,
          stock: item.articleType === 'container' ? ('vacio' as const) : undefined,
          quantity: item.quantity,
          reason: `Compra a ${supplier.name}`,
          createdBy: recordedBy,
        })),
      );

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
