import { CashRegisterStatus } from '../../../shared/enums/cashRegisterStatus.enum';
import { DeliveryStatus } from '../../../shared/enums/deliveryStatus.enum';
import { ConflictError, NotFoundError } from '../../../shared/errors/app.error';
import { transactionRunner } from '../../../shared/utils/transaction.util';
import { clientMovementService } from '../../client/services/clientMovement.service';
import { deliveryService } from '../../delivery/services/delivery.service';
import { saleService } from '../../sale/services/sale.service';
import { calculateExpectedCash, calculateSaleTotals, toCents } from '../helpers/cashRegister.helpers';
import type { TruckReturnInput } from '../helpers/truckReturn.helpers';
import { cashRegisterService } from '../services/cashRegister.service';
import { expenseService } from '../services/expense.service';
import { supplierMovementService } from '../services/supplierMovement.service';
import { truckReturnUseCases } from './truckReturn.useCases';

export interface CloseCashRegisterInput {
  countedCashCents: number;
  notes?: string;
  returns: TruckReturnInput[];
}

async function getDelivery(id: string) {
  const delivery = await deliveryService.findById(id);
  if (!delivery) {
    throw new NotFoundError('Reparto no encontrado');
  }
  return delivery;
}

/** Ventas y plata que entró y salió entre la apertura y `until`. */
async function getSummary(register: { openedAt: Date; openingCashCents: number }, until: Date) {
  const from = register.openedAt;
  const [sales, clientPayments, supplierPaymentsCents, expensesCents] = await Promise.all([
    saleService.listBetween(from, until),
    clientMovementService.cashPaymentsBetween(from, until),
    supplierMovementService.cashPaymentsCentsBetween(from, until),
    expenseService.cashCentsBetween(from, until),
  ]);
  const flow = {
    ...calculateSaleTotals(sales),
    clientPaymentsCents: toCents(clientPayments),
    supplierPaymentsCents,
    expensesCents,
  };
  const expectedCashCents = calculateExpectedCash({
    openingCashCents: register.openingCashCents,
    ...flow,
  });
  return { sales, totals: { ...flow, expectedCashCents } };
}

export const cashRegisterUseCases = {
  list: () => cashRegisterService.list(),

  async getById(id: string) {
    const register = await cashRegisterService.findById(id);
    if (!register) {
      throw new NotFoundError('Caja no encontrada');
    }
    return register;
  },

  /** La caja abierta con sus totales y lo que hay en el camión, o null si no hay ninguna. */
  async getCurrent() {
    const register = await cashRegisterService.findOpen();
    if (!register) return null;
    const [{ totals }, truck] = await Promise.all([
      getSummary(register, new Date()),
      truckReturnUseCases.listLoaded(),
    ]);
    return { register, totals, truck };
  },

  async open(delivery: string, openingCashCents: number, openedBy: string) {
    const { status } = await getDelivery(delivery);
    if (status === DeliveryStatus.RENDIDO || (await cashRegisterService.findByDelivery(delivery))) {
      throw new ConflictError('Ese reparto ya tiene su caja');
    }
    if (await cashRegisterService.findOpen()) {
      throw new ConflictError('Ya hay una caja abierta: cerrala antes de abrir otra');
    }
    return cashRegisterService.create({ delivery, openingCashCents, openedBy });
  },

  /** Cierra la caja, devuelve el camión al stock y deja el reparto rendido. Todo junto o nada. */
  async close(id: string, input: CloseCashRegisterInput, closedBy: string) {
    const register = await this.getById(id);
    if (register.status !== CashRegisterStatus.ABIERTO) {
      throw new ConflictError('Esa caja ya está cerrada');
    }
    const deliveryId = String(register.delivery);
    const delivery = await getDelivery(deliveryId);
    if (delivery.status !== DeliveryStatus.FINALIZADO) {
      throw new ConflictError('Primero hay que finalizar el reparto');
    }

    const closedAt = new Date();
    const { sales, totals } = await getSummary(register, closedAt);
    const returns = await truckReturnUseCases.review(input.returns, sales);

    return transactionRunner.run(async () => {
      const closed = await cashRegisterService.close(id, {
        ...totals,
        countedCashCents: input.countedCashCents,
        differenceCents: input.countedCashCents - totals.expectedCashCents,
        returns,
        notes: input.notes,
        closedAt,
        closedBy,
      });
      if (!closed) {
        throw new ConflictError('Esa caja ya está cerrada');
      }
      await truckReturnUseCases.apply(returns, closedBy);
      await deliveryService.updateStatus(deliveryId, DeliveryStatus.RENDIDO);
      return closed;
    });
  },
};
