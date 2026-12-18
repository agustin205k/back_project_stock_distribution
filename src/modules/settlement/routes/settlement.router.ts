import { Router } from 'express';
import { body, param } from 'express-validator';
import { authorize } from '../../../middleware/authorize.middleware';
import { authenticate } from '../../../middleware/jwt.middleware';
import { validate } from '../../../middleware/validator.middleware';
import { UserRole } from '../../../shared/enums/role.enum';
import { cashRegisterController } from '../controllers/cashRegister.controller';

const settlementRouter = Router();

settlementRouter.use(authenticate, authorize(UserRole.ADMIN));

const MAX_CENTS = 10_000_000_000;
const idParam = param('id').isMongoId().withMessage('Id inválido');

// ---------- Caja ----------

settlementRouter.get('/cash-registers', cashRegisterController.list);
settlementRouter.get('/cash-registers/current', cashRegisterController.getCurrent);
settlementRouter.get('/cash-registers/:id', idParam, validate, cashRegisterController.get);

settlementRouter.post(
  '/cash-registers',
  body('delivery').isString().bail().isMongoId().withMessage('Reparto inválido'),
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
  // Conteo de lo que volvió en el camión. Si no salió nada cargado, va una lista vacía.
  body('returns')
    .isArray({ max: 200 })
    .withMessage('Falta el conteo de lo que volvió en el camión'),
  body('returns.*.container').isString().bail().isMongoId().withMessage('Envase inválido'),
  body('returns.*.full')
    .isInt({ min: 0, max: 1_000_000 })
    .withMessage('Cantidad de llenos inválida')
    .toInt(),
  body('returns.*.empty')
    .isInt({ min: 0, max: 1_000_000 })
    .withMessage('Cantidad de vacíos inválida')
    .toInt(),
  validate,
  cashRegisterController.close,
);

export { settlementRouter };
