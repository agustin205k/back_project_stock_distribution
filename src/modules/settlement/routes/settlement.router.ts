import { Router } from 'express';
import { body, param, query } from 'express-validator';
import { authMiddleware } from '../../../middleware/auth.middleware';
import { roleMiddleware } from '../../../middleware/role.middleware';
import { validate } from '../../../middleware/validator.middleware';
import { ExpenseCategory } from '../../../shared/enums/expenseCategory.enum';
import { PaymentMethod } from '../../../shared/enums/paymentMethod.enum';
import { MONTH_PATTERN } from '../../../shared/utils/month.util';
import { cashRegisterController } from '../controllers/cashRegister.controller';
import { expenseController } from '../controllers/expense.controller';
import { monthlyResultController } from '../controllers/monthlyResult.controller';

const settlementRouter = Router();

settlementRouter.use(authMiddleware, roleMiddleware('admin'));

const MAX_CENTS = 10_000_000_000;
const idParam = param('id').isMongoId().withMessage('Id inválido');
const monthQuery = query('month')
  .optional()
  .matches(MONTH_PATTERN)
  .withMessage('El mes tiene que ser AAAA-MM');

// ---------- Caja ----------

settlementRouter.get('/cash-registers', cashRegisterController.list);
settlementRouter.get('/cash-registers/current', cashRegisterController.getCurrent);

settlementRouter.post(
  '/cash-registers',
  body('openingCashCents')
    .isInt({ min: 0, max: MAX_CENTS })
    .withMessage('El efectivo inicial debe ser un entero en centavos')
    .toInt(),
  validate,
  cashRegisterController.open,
);

settlementRouter.post(
  '/cash-registers/:id/close',
  idParam,
  body('countedCashCents')
    .isInt({ min: 0, max: MAX_CENTS })
    .withMessage('El efectivo contado debe ser un entero en centavos')
    .toInt(),
  body('notes').optional().isString().trim().isLength({ max: 200 }).withMessage('Nota inválida'),
  validate,
  cashRegisterController.close,
);

// ---------- Gastos ----------

settlementRouter.get('/expenses', monthQuery, validate, expenseController.list);

settlementRouter.post(
  '/expenses',
  body('category').isIn(Object.values(ExpenseCategory)).withMessage('Categoría inválida'),
  body('description')
    .isString()
    .trim()
    .isLength({ min: 1, max: 200 })
    .withMessage('La descripción es obligatoria'),
  body('amountCents')
    .isInt({ min: 1, max: MAX_CENTS })
    .withMessage('El importe debe ser un entero en centavos mayor a 0')
    .toInt(),
  body('paymentMethod')
    .isIn([PaymentMethod.EFECTIVO, PaymentMethod.TRANSFERENCIA])
    .withMessage('Medio de pago inválido'),
  validate,
  expenseController.create,
);

settlementRouter.post('/expenses/:id/cancel', idParam, validate, expenseController.cancel);

// ---------- Resultado del mes ----------

settlementRouter.get('/results', monthQuery, validate, monthlyResultController.get);

export { settlementRouter };
