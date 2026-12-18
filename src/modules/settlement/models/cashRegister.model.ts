import { Schema, model, type InferSchemaType, Types } from 'mongoose';
import { CashRegisterStatus } from '../../../shared/enums/cashRegisterStatus.enum';

const truckReturnSchema = new Schema(
  {
    container: { type: Types.ObjectId, ref: 'Container', required: true },
    name: { type: String, required: true },
    loaded: { type: Number, required: true, min: 0 },
    returnedFull: { type: Number, required: true, min: 0 },
    returnedEmpty: { type: Number, required: true, min: 0 },
    sold: { type: Number, required: true, min: 0 },
    registered: { type: Number, required: true, min: 0 },
    missing: { type: Number, required: true },
  },
  { _id: false },
);

const cashRegisterSchema = new Schema(
  {
    delivery: { type: Types.ObjectId, ref: 'Delivery', required: true, unique: true },
    openedBy: { type: Types.ObjectId, ref: 'User', required: true },
    closedBy: { type: Types.ObjectId, ref: 'User' },
    openedAt: { type: Date, default: Date.now, required: true },
    closedAt: { type: Date },
    /** Efectivo con el que arranca la caja. */
    openingCashCents: { type: Number, default: 0, min: 0 },
    /** Ventas cobradas en efectivo. */
    cashTotalCents: { type: Number, default: 0, min: 0 },
    /** Cobros en efectivo de cuentas corrientes de clientes. */
    clientPaymentsCents: { type: Number, default: 0, min: 0 },
    /** Pagos en efectivo a proveedores. */
    supplierPaymentsCents: { type: Number, default: 0, min: 0 },
    /** Gastos pagados en efectivo. */
    expensesCents: { type: Number, default: 0, min: 0 },
    /** Puede quedar negativo si salió más efectivo del que entró. */
    expectedCashCents: { type: Number, default: 0 },
    countedCashCents: { type: Number, default: 0, min: 0 },
    transferTotalCents: { type: Number, default: 0, min: 0 },
    fiadoTotalCents: { type: Number, default: 0, min: 0 },
    totalCents: { type: Number, default: 0, min: 0 },
    differenceCents: { type: Number, default: 0 },
    /** Lo que volvió en el camión al cerrar. */
    returns: { type: [truckReturnSchema], default: [] },
    notes: { type: String, trim: true },
    status: {
      type: String,
      enum: Object.values(CashRegisterStatus),
      default: CashRegisterStatus.ABIERTO,
    },
  },
  { timestamps: true },
);

// Una sola caja abierta a la vez, aunque la abran dos personas al mismo tiempo.
cashRegisterSchema.index(
  { status: 1 },
  { unique: true, partialFilterExpression: { status: CashRegisterStatus.ABIERTO } },
);

export type CashRegister = InferSchemaType<typeof cashRegisterSchema>;
export const CashRegisterModel = model('CashRegister', cashRegisterSchema);
