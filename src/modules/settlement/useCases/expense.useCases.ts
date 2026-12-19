import { PaymentMethod } from '../../../shared/enums/paymentMethod.enum';
import { ConflictError, NotFoundError } from '../../../shared/errors/app.error';
import { currentMonth, monthRange } from '../../../shared/utils/month.util';
import { cashRegisterService } from '../services/cashRegister.service';
import { expenseService, type ExpenseData } from '../services/expense.service';

export const expenseUseCases = {
  /** Gastos del mes (también los anulados, que no suman al total). */
  async listByMonth(month = currentMonth()) {
    const { from, to } = monthRange(month);
    const [expenses, totalCents] = await Promise.all([
      expenseService.listBetween(from, to),
      expenseService.totalCentsBetween(from, to),
    ]);
    return { month, totalCents, expenses };
  },

  /** Lo que se paga en efectivo sale de la caja, así que tiene que estar abierta. */
  async create(data: Omit<ExpenseData, 'delivery'>) {
    const register = await cashRegisterService.findOpen();
    if (data.paymentMethod === PaymentMethod.EFECTIVO && !register) {
      throw new ConflictError('Para pagar en efectivo primero hay que abrir la caja');
    }
    return expenseService.create({
      ...data,
      delivery: register ? String(register.delivery) : undefined,
    });
  },

  /** Un gasto no se borra: se anula y queda quién y cuándo. */
  async cancel(id: string, cancelledBy: string) {
    if (!(await expenseService.findById(id))) {
      throw new NotFoundError('Gasto no encontrado');
    }
    const expense = await expenseService.cancel(id, cancelledBy);
    if (!expense) {
      throw new ConflictError('Ese gasto ya está anulado');
    }
    return expense;
  },
};
