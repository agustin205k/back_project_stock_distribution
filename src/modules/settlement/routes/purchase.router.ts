import { Router } from 'express';
import { body, param, query } from 'express-validator';
import { authorize } from '../../../middleware/authorize.middleware';
import { authenticate } from '../../../middleware/jwt.middleware';
import { validate } from '../../../middleware/validator.middleware';
import { UserRole } from '../../../shared/enums/role.enum';
import { purchaseController } from '../controllers/purchase.controller';
import { PURCHASE_ARTICLE_TYPES } from '../models/purchase.model';

const purchaseRouter = Router();

purchaseRouter.use(authenticate, authorize(UserRole.ADMIN));

purchaseRouter.get(
  '/',
  query('supplier').optional().isMongoId().withMessage('Proveedor inválido'),
  validate,
  purchaseController.list,
);

purchaseRouter.get(
  '/:id',
  param('id').isMongoId().withMessage('Id inválido'),
  validate,
  purchaseController.get,
);

purchaseRouter.post(
  '/',
  body('supplier').isString().bail().isMongoId().withMessage('Proveedor inválido'),
  body('items')
    .isArray({ min: 1, max: 50 })
    .withMessage('La compra debe tener entre 1 y 50 artículos'),
  body('items.*.articleType').isIn(PURCHASE_ARTICLE_TYPES).withMessage('Tipo de artículo inválido'),
  body('items.*.article').isString().bail().isMongoId().withMessage('Artículo inválido'),
  body('items.*.quantity')
    .isInt({ min: 1, max: 1_000_000 })
    .withMessage('La cantidad debe ser un entero mayor a 0')
    .toInt(),
  body('items.*.unitCostCents')
    .isInt({ min: 1, max: 10_000_000_000 })
    .withMessage('El costo debe ser un entero en centavos mayor a 0')
    .toInt(),
  body('notes').optional().isString().trim().isLength({ max: 200 }).withMessage('Nota inválida'),
  validate,
  purchaseController.create,
);

export { purchaseRouter };
