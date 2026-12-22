import { Schema, model, type InferSchemaType, Types } from 'mongoose';

/** Lo que se compra: producto terminado, envase vacío o insumo (agua / gas). */
export const PURCHASE_ARTICLE_TYPES = ['product', 'container', 'supply'] as const;
export type PurchaseArticleType = (typeof PURCHASE_ARTICLE_TYPES)[number];

const purchaseItemSchema = new Schema(
  {
    articleType: { type: String, enum: PURCHASE_ARTICLE_TYPES, required: true },
    article: { type: Types.ObjectId, required: true },
    /** Nombre al momento de la compra, para que el historial no cambie. */
    name: { type: String, required: true },
    quantity: { type: Number, required: true, min: 0 },
    unitCostCents: { type: Number, required: true, min: 0 },
    subtotalCents: { type: Number, required: true, min: 0 },
  },
  { _id: false },
);

const purchaseSchema = new Schema(
  {
    supplier: { type: Types.ObjectId, ref: 'Supplier', required: true },
    items: { type: [purchaseItemSchema], required: true },
    totalCents: { type: Number, required: true, min: 0 },
    /** Número de la boleta o factura del proveedor. */
    invoiceNumber: { type: String, trim: true, maxlength: 40 },
    notes: { type: String, trim: true },
    recordedBy: { type: Types.ObjectId, ref: 'User', required: true },
    date: { type: Date, required: true, default: Date.now },
  },
  { timestamps: true },
);

purchaseSchema.index({ supplier: 1, date: -1 });
purchaseSchema.index({ date: -1 });

export type Purchase = InferSchemaType<typeof purchaseSchema>;
export const PurchaseModel = model('Purchase', purchaseSchema);
