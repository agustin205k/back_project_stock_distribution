import type { ExpenseCategory } from '../../../shared/enums/expenseCategory.enum';
import { PaymentMethod } from '../../../shared/enums/paymentMethod.enum';
import { ExpenseModel } from '../models/expense.model';

export interface ExpenseData {
  category: ExpenseCategory;
  description: string;
  amountCents: number;
  paymentMethod: PaymentMethod.EFECTIVO | PaymentMethod.TRANSFERENCIA;
  recordedBy: string;
}

async function sumCents(filter: Record<string, unknown>) {
  const [result] = await ExpenseModel.aggregate<{ total: number }>([
    // `null` también encuentra los gastos guardados sin ese campo.
    { $match: { ...filter, cancelledAt: null } },
    { $group: { _id: null, total: { $sum: '$amountCents' } } },
  ]);
  return result?.total ?? 0;
}

/** Los períodos van desde `from` (incluido) hasta `to` (excluido). */
export const expenseService = {
  create: (data: ExpenseData) => ExpenseModel.create(data),
  findById: (id: string) => ExpenseModel.findById(id),
  listBetween: (from: Date, to: Date) =>
    ExpenseModel.find({ date: { $gte: from, $lt: to } }).sort({ date: -1 }),

  /** Centavos gastados en el período, sin los anulados. */
  totalCentsBetween: (from: Date, to: Date) => sumCents({ date: { $gte: from, $lt: to } }),
  cashCentsBetween: (from: Date, to: Date) =>
    sumCents({ date: { $gte: from, $lt: to }, paymentMethod: PaymentMethod.EFECTIVO }),

  transferCentsBetween: (from: Date, to: Date) =>
    sumCents({ date: { $gte: from, $lt: to }, paymentMethod: PaymentMethod.TRANSFERENCIA }),

  /** Devuelve null si ya estaba anulado. */
  cancel: (id: string, cancelledBy: string) =>
    ExpenseModel.findOneAndUpdate(
      { _id: id, cancelledAt: null },
      { $set: { cancelledAt: new Date(), cancelledBy } },
      { returnDocument: 'after' },
    ),
};
