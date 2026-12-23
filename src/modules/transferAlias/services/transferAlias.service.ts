import { AccountMovementModel } from '../../account/models/accountMovement.model';
import { SaleModel } from '../../sale/models/sale.model';
import { TransferAliasModel } from '../models/transferAlias.model';

export interface TransferIncome {
  alias: string | null;
  date: string;
  total: number;
  count: number;
}

const byAliasAndDate = (amount: string) => [
  {
    $group: {
      _id: { alias: { $ifNull: ['$transferAlias', null] }, date: '$date' },
      total: { $sum: amount },
      count: { $sum: 1 },
    },
  },
  { $project: { _id: 0, alias: '$_id.alias', date: '$_id.date', total: 1, count: 1 } },
];

export const transferAliasService = {
  listActive: () => TransferAliasModel.find({ isActive: true }).sort({ alias: 1 }),
  findByAlias: (alias: string) => TransferAliasModel.findOne({ alias: alias.trim().toLowerCase() }),

  save: (alias: string, holder: string | undefined, createdBy: string) =>
    TransferAliasModel.findOneAndUpdate(
      { alias: alias.trim().toLowerCase() },
      { $set: { isActive: true, ...(holder ? { holder } : {}) }, $setOnInsert: { createdBy } },
      { upsert: true, returnDocument: 'after', runValidators: true },
    ),

  deactivate: (id: string) =>
    TransferAliasModel.findByIdAndUpdate(id, { $set: { isActive: false } }, { returnDocument: 'after' }),

  salesIncome: (from: string, to: string) =>
    SaleModel.aggregate<TransferIncome>([
      {
        $match: {
          status: 'compro',
          paymentMethod: 'transferencia',
          date: { $gte: from, $lte: to },
        },
      },
      ...byAliasAndDate('$initialPayment'),
    ]),

  paymentsIncome: (from: string, to: string) =>
    AccountMovementModel.aggregate<TransferIncome>([
      {
        $match: {
          type: 'pago',
          paymentMethod: 'transferencia',
          date: { $gte: from, $lte: to },
        },
      },
      ...byAliasAndDate('$amount'),
    ]),
};
