import { CashRegisterStatus } from '../../../shared/enums/cashRegisterStatus.enum';
import type { TruckReturn } from '../helpers/truckReturn.helpers';
import { CashRegisterModel, type CashRegister } from '../models/cashRegister.model';

export interface OpenCashRegisterData {
  delivery: string;
  openingCashCents: number;
  openedBy: string;
}

export type CloseCashRegisterData = Partial<Omit<CashRegister, 'closedBy' | 'returns'>> & {
  closedBy: string;
  returns: TruckReturn[];
};

export const cashRegisterService = {
  create: (data: OpenCashRegisterData) => CashRegisterModel.create(data),
  list: () => CashRegisterModel.find().populate('delivery').sort({ openedAt: -1 }).limit(100),
  findById: (id: string) => CashRegisterModel.findById(id),
  findOpen: () => CashRegisterModel.findOne({ status: CashRegisterStatus.ABIERTO }),
  findByDelivery: (delivery: string) => CashRegisterModel.findOne({ delivery }),

  /** Cierra solo si sigue abierta: devuelve null si otra persona la cerró antes. */
  close: (id: string, data: CloseCashRegisterData) =>
    CashRegisterModel.findOneAndUpdate(
      { _id: id, status: CashRegisterStatus.ABIERTO },
      { $set: { ...data, status: CashRegisterStatus.CERRADO } },
      { returnDocument: 'after', runValidators: true },
    ),
};
