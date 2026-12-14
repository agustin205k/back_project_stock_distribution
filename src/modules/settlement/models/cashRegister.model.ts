import { Schema, model, type InferSchemaType, Types } from 'mongoose';
import { CashRegisterStatus } from '../../../shared/enums/cashRegisterStatus.enum';

const cashRegisterSchema = new Schema(
  {
    delivery: { type: Types.ObjectId, ref: 'Delivery', required: true, unique: true },
    openedBy: { type: Types.ObjectId, ref: 'User', required: true },
    closedBy: { type: Types.ObjectId, ref: 'User' },
    openedAt: { type: Date, default: Date.now, required: true },
    closedAt: { type: Date },
    expectedCashCents: { type: Number, default: 0, min: 0 },
    countedCashCents: { type: Number, default: 0, min: 0 },
    transferTotalCents: { type: Number, default: 0, min: 0 },
    fiadoTotalCents: { type: Number, default: 0, min: 0 },
    totalCents: { type: Number, default: 0, min: 0 },
    differenceCents: { type: Number, default: 0 },
    status: {
      type: String,
      enum: Object.values(CashRegisterStatus),
      default: CashRegisterStatus.ABIERTO,
    },
  },
  { timestamps: true },
);

export type CashRegister = InferSchemaType<typeof cashRegisterSchema>;
export const CashRegisterModel = model('CashRegister', cashRegisterSchema);
