import type { PurchaseArticleType } from '../models/purchase.model';

export interface PurchaseItemInput {
  articleType: PurchaseArticleType;
  article: string;
  quantity: number;
  unitCostCents: number;
}

export interface PurchaseItem extends PurchaseItemInput {
  name: string;
  subtotalCents: number;
}

/** Subtotal en centavos enteros (los insumos pueden llevar cantidades con decimales). */
export function itemSubtotalCents(item: Pick<PurchaseItemInput, 'quantity' | 'unitCostCents'>) {
  return Math.round(item.quantity * item.unitCostCents);
}

export function purchaseTotalCents(items: Array<Pick<PurchaseItem, 'subtotalCents'>>) {
  return items.reduce((total, item) => total + item.subtotalCents, 0);
}

/** Indica si el mismo artículo viene más de una vez en la compra. */
export function hasRepeatedArticles(
  items: Array<Pick<PurchaseItemInput, 'articleType' | 'article'>>,
) {
  const keys = items.map((item) => `${item.articleType}:${item.article.toLowerCase()}`);
  return new Set(keys).size !== keys.length;
}
