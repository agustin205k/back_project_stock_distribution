import { CashRegisterStatus } from '../../../shared/enums/cashRegisterStatus.enum';
import { ConflictError, NotFoundError } from '../../../shared/errors/app.error';
import { isDuplicateError } from '../../../shared/utils/withTransaction';
import { accountMovementServices } from '../../account/services/accountMovement.service';
import { deliveryServices } from '../../delivery/services/delivery.service';
import { saleService } from '../../sale/services/sale.service';
import { calculateExpectedCash, calculateSaleTotals, toCents } from '../helpers/cashRegister.helpers';
import { cashRegisterService } from '../services/cashRegister.service';
import { expenseService } from '../services/expense.service';
import { supplierMovementService } from '../services/supplierMovement.service';

export interface CloseCashRegisterInput {
  countedCashCents: number;
  notes?: string;
}

const ALREADY_OPEN = 'Ya hay una caja abierta: cerrala antes de abrir otra';

/** Ventas y plata que entró y salió entre la apertura y `until`. */
async function getTotals(register: { openedAt: Date; openingCashCents: number }, until: Date) {
  const from = register.openedAt;
  const [
    sales,
    clientPayments,
    supplierPaymentsCents,
    expensesCents,
    transferExpensesCents,
  ] = await Promise.all([
    saleService.listSoldBetween(from, until),
    accountMovementServices.cashPaymentsBetween(from, until),
    supplierMovementService.cashPaymentsCentsBetween(from, until),
    expenseService.cashCentsBetween(from, until),
    expenseService.transferCentsBetween(from, until),
  ]);
  const flow = {
    ...calculateSaleTotals(sales),
    clientPaymentsCents: toCents(clientPayments),
    supplierPaymentsCents,
    expensesCents,
    transferExpensesCents,
  };
  return {
    ...flow,
    expectedCashCents: calculateExpectedCash({
      openingCashCents: register.openingCashCents,
      ...flow,
    }),
  };
}

export const cashRegisterUseCases = {
  listClosed: () => cashRegisterService.listClosed(),

  /** La caja abierta con sus totales, o null si no hay ninguna. */
  async getCurrent() {
    const register = await cashRegisterService.findOpen();
    if (!register) return null;
    const [totals, delivery] = await Promise.all([
      getTotals(register, new Date()),
      deliveryServices.findActive(),
    ]);
    return { register, totals, deliveryInProgress: delivery !== null };
  },

  async open(openingCashCents: number, openedBy: string) {
    if (await cashRegisterService.findOpen()) {
      throw new ConflictError(ALREADY_OPEN);
    }
    try {
      return await cashRegisterService.create({ openingCashCents, openedBy });
    } catch (error) {
      // Dos dispositivos la abrieron a la vez: el índice único frenó al segundo.
      if (isDuplicateError(error)) throw new ConflictError(ALREADY_OPEN);
      throw error;
    }
  },

  /** Cierra la caja y guarda la diferencia con lo contado. */
  async close(id: string, input: CloseCashRegisterInput, closedBy: string) {
    const register = await cashRegisterService.findById(id);
    if (!register) {
      throw new NotFoundError('Caja no encontrada');
    }
    if (register.status !== CashRegisterStatus.ABIERTO) {
      throw new ConflictError('Esa caja ya está cerrada');
    }
    if (await deliveryServices.findActive()) {
      throw new ConflictError('Primero hay que finalizar el reparto');
    }

    const closedAt = new Date();
    const totals = await getTotals(register, closedAt);
    const closed = await cashRegisterService.close(id, {
      ...totals,
      countedCashCents: input.countedCashCents,
      differenceCents: input.countedCashCents - totals.expectedCashCents,
      notes: input.notes,
      closedAt,
      closedBy,
    });
    if (!closed) {
      throw new ConflictError('Esa caja ya está cerrada');
    }
    return closed;
  },
};
