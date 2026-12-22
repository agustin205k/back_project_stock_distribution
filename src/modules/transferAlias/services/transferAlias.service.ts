import { AccountMovementModel } from '../../account/models/accountMovement.model';
import { SaleModel } from '../../sale/models/sale.model';
import { TransferAliasModel } from '../models/transferAlias.model';

/** Lo que entró por transferencia a un alias en un día, en pesos. `alias` null: no se indicó. */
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

  /** Agenda el alias; si estaba dado de baja lo reactiva. */
  save: (alias: string, holder: string | undefined, createdBy: string) =>
    TransferAliasModel.findOneAndUpdate(
      { alias: alias.trim().toLowerCase() },
      { $set: { isActive: true, ...(holder ? { holder } : {}) }, $setOnInsert: { createdBy } },
      { upsert: true, returnDocument: 'after', runValidators: true },
    ),

  deactivate: (id: string) =>
    TransferAliasModel.findByIdAndUpdate(id, { $set: { isActive: false } }, { returnDocument: 'after' }),

  /** Ventas pagadas por transferencia entre dos fechas (AAAA-MM-DD, incluidas). */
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

  /** Deudas cobradas por transferencia entre dos fechas. */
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
