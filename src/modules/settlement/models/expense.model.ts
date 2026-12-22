import { Schema, model, type InferSchemaType, Types } from 'mongoose';
import { PaymentMethod } from '../../../shared/enums/paymentMethod.enum';

const expenseSchema = new Schema(
  {
    delivery: { type: Types.ObjectId, ref: 'Delivery' },
    supplier: { type: Types.ObjectId, ref: 'Supplier' },
    category: { type: String, required: true, trim: true },
    description: { type: String, required: true, trim: true },
    amountCents: { type: Number, required: true, min: 0 },
    paymentMethod: {
      type: String,
      enum: Object.values(PaymentMethod),
      required: true,
    },
    recordedBy: { type: Types.ObjectId, ref: 'User', required: true },
    date: { type: Date, required: true, default: Date.now },
    /** Un gasto no se borra: se anula. */
    cancelledAt: { type: Date },
    cancelledBy: { type: Types.ObjectId, ref: 'User' },
  },
  { timestamps: true },
);

expenseSchema.index({ delivery: 1 });
expenseSchema.index({ supplier: 1 });
expenseSchema.index({ date: -1 });

export type Expense = InferSchemaType<typeof expenseSchema>;
export const ExpenseModel = model('Expense', expenseSchema);
