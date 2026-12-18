import { Schema, model, type InferSchemaType, Types } from 'mongoose';
import { PaymentMethod } from '../../../shared/enums/paymentMethod.enum';

/** Movimiento de la cuenta corriente: 'cargo' es lo que se le debe, 'pago' lo que se le pagó. */
const supplierMovementSchema = new Schema(
  {
    supplier: { type: Types.ObjectId, ref: 'Supplier', required: true },
    type: { type: String, enum: ['cargo', 'pago'], required: true },
    amountCents: { type: Number, required: true, min: 1 },
    purchase: { type: Types.ObjectId, ref: 'Purchase' },
    paymentMethod: {
      type: String,
      enum: [PaymentMethod.EFECTIVO, PaymentMethod.TRANSFERENCIA],
    },
    notes: { type: String, trim: true },
    recordedBy: { type: Types.ObjectId, ref: 'User', required: true },
    date: { type: Date, required: true, default: Date.now },
  },
  { timestamps: true },
);

supplierMovementSchema.index({ supplier: 1, date: -1 });

export type SupplierMovement = InferSchemaType<typeof supplierMovementSchema>;
export const SupplierMovementModel = model('SupplierMovement', supplierMovementSchema);
