import { Router } from 'express';
import { body, param } from 'express-validator';
import { authMiddleware } from '../../../middleware/auth.middleware';
import { roleMiddleware } from '../../../middleware/role.middleware';
import { validate } from '../../../middleware/validator.middleware';
import { cashRegisterController } from '../controllers/cashRegister.controller';

const settlementRouter = Router();

settlementRouter.use(authMiddleware, roleMiddleware('admin'));

const MAX_CENTS = 10_000_000_000;
const idParam = param('id').isMongoId().withMessage('Id inválido');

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

export { settlementRouter };
