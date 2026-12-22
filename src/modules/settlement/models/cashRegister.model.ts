import { Schema, model, type InferSchemaType, Types } from 'mongoose';
import { CashRegisterStatus } from '../../../shared/enums/cashRegisterStatus.enum';

const cashRegisterSchema = new Schema(
  {
    openedBy: { type: Types.ObjectId, ref: 'User', required: true },
    closedBy: { type: Types.ObjectId, ref: 'User' },
    openedAt: { type: Date, default: Date.now, required: true },
    closedAt: { type: Date },
    /** Efectivo con el que arranca la caja. */
    openingCashCents: { type: Number, default: 0, min: 0 },
    /** Ventas cobradas en efectivo. */
    cashTotalCents: { type: Number, default: 0, min: 0 },
    /** Deudas de clientes cobradas en efectivo. */
    clientPaymentsCents: { type: Number, default: 0, min: 0 },
    /** Pagos en efectivo a proveedores. */
    supplierPaymentsCents: { type: Number, default: 0, min: 0 },
    /** Gastos pagados en efectivo. */
    expensesCents: { type: Number, default: 0, min: 0 },
    /** Gastos pagados por transferencia: no salen del efectivo de la caja. */
    transferExpensesCents: { type: Number, default: 0, min: 0 },
    /** Puede quedar negativo si salió más efectivo del que entró. */
    expectedCashCents: { type: Number, default: 0 },
    countedCashCents: { type: Number, default: 0, min: 0 },
    transferTotalCents: { type: Number, default: 0, min: 0 },
    fiadoTotalCents: { type: Number, default: 0, min: 0 },
    totalCents: { type: Number, default: 0, min: 0 },
    differenceCents: { type: Number, default: 0 },
    notes: { type: String, trim: true },
    status: {
      type: String,
      enum: Object.values(CashRegisterStatus),
      default: CashRegisterStatus.ABIERTO,
    },
  },
  { timestamps: true },
);

// Una sola caja abierta a la vez, aunque la abran dos dispositivos al mismo tiempo.
cashRegisterSchema.index(
  { status: 1 },
  { unique: true, partialFilterExpression: { status: CashRegisterStatus.ABIERTO } },
);

export type CashRegister = InferSchemaType<typeof cashRegisterSchema>;

// Colección propia: la anterior ("cashregisters") tiene un índice único por
// reparto que no dejaría guardar más de una caja sin reparto.
export const CashRegisterModel = model('CashRegister', cashRegisterSchema, 'cajas');
