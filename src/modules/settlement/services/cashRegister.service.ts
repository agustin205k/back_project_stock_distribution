import { CashRegisterStatus } from '../../../shared/enums/cashRegisterStatus.enum';
import { CashRegisterModel, type CashRegister } from '../models/cashRegister.model';

export interface OpenCashRegisterData {
  openingCashCents: number;
  openedBy: string;
}

export type CloseCashRegisterData = Partial<Omit<CashRegister, 'closedBy'>> & { closedBy: string };

export const cashRegisterService = {
  create: (data: OpenCashRegisterData) => CashRegisterModel.create(data),
  listClosed: () =>
    CashRegisterModel.find({ status: CashRegisterStatus.CERRADO }).sort({ closedAt: -1 }).limit(100),
  findById: (id: string) => CashRegisterModel.findById(id),
  findOpen: () => CashRegisterModel.findOne({ status: CashRegisterStatus.ABIERTO }),

  /** Cierra solo si sigue abierta: devuelve null si otro dispositivo la cerró antes. */
  close: (id: string, data: CloseCashRegisterData) =>
    CashRegisterModel.findOneAndUpdate(
      { _id: id, status: CashRegisterStatus.ABIERTO },
      { $set: { ...data, status: CashRegisterStatus.CERRADO } },
      { returnDocument: 'after', runValidators: true },
    ),
};
