import { PaymentMethod } from '../../../shared/enums/paymentMethod.enum';
import { ConflictError, NotFoundError } from '../../../shared/errors/app.error';
import { currentMonth, monthRange } from '../../../shared/utils/month.util';
import { cashRegisterService } from '../services/cashRegister.service';
import { expenseService, type ExpenseData } from '../services/expense.service';

export const expenseUseCases = {
  async listByMonth(month = currentMonth()) {
    const { from, to } = monthRange(month);
    const [expenses, totalCents] = await Promise.all([
      expenseService.listBetween(from, to),
      expenseService.totalCentsBetween(from, to),
    ]);
    return { month, totalCents, expenses };
  },

  async create(data: ExpenseData) {
    if (data.paymentMethod === PaymentMethod.EFECTIVO && !(await cashRegisterService.findOpen())) {
      throw new ConflictError('Para pagar en efectivo primero hay que abrir la caja');
    }
    return expenseService.create(data);
  },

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
