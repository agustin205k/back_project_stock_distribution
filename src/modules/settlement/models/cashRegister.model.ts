import { Schema, model, type InferSchemaType, Types } from 'mongoose';
import { CashRegisterStatus } from '../../../shared/enums/cashRegisterStatus.enum';

const cashRegisterSchema = new Schema(
  {
    openedBy: { type: Types.ObjectId, ref: 'User', required: true },
    closedBy: { type: Types.ObjectId, ref: 'User' },
    openedAt: { type: Date, default: Date.now, required: true },
    closedAt: { type: Date },
    openingCashCents: { type: Number, default: 0, min: 0 },
    cashTotalCents: { type: Number, default: 0, min: 0 },
    clientPaymentsCents: { type: Number, default: 0, min: 0 },
    supplierPaymentsCents: { type: Number, default: 0, min: 0 },
    expensesCents: { type: Number, default: 0, min: 0 },
    transferExpensesCents: { type: Number, default: 0, min: 0 },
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

cashRegisterSchema.index(
  { status: 1 },
  { unique: true, partialFilterExpression: { status: CashRegisterStatus.ABIERTO } },
);

export type CashRegister = InferSchemaType<typeof cashRegisterSchema>;

export const CashRegisterModel = model('CashRegister', cashRegisterSchema, 'cajas');
