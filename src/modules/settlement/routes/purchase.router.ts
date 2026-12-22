import { Router } from 'express';
import { body, param, query } from 'express-validator';
import { roleMiddleware } from '../../../middleware/role.middleware';
import { authMiddleware } from '../../../middleware/auth.middleware';
import { validate } from '../../../middleware/validator.middleware';
import { purchaseController } from '../controllers/purchase.controller';
import { PURCHASE_ARTICLE_TYPES } from '../models/purchase.model';

const purchaseRouter = Router();

purchaseRouter.use(authMiddleware, roleMiddleware('admin'));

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
    .isFloat({ gt: 0, max: 1_000_000 })
    .withMessage('La cantidad debe ser mayor a 0')
    .bail()
    .toFloat()
    .custom((quantity, { req, pathValues }) => {
      const item = req.body.items[Number(pathValues?.[0])];
      return item?.articleType === 'supply' || Number.isInteger(quantity);
    })
    .withMessage('La cantidad de productos y envases debe ser un entero'),
  body('items.*.unitCostCents')
    .isInt({ min: 1, max: 10_000_000_000 })
    .withMessage('El costo debe ser un entero en centavos mayor a 0')
    .toInt(),
  body('invoiceNumber')
    .optional()
    .isString()
    .trim()
    .isLength({ max: 40 })
    .withMessage('Número de boleta inválido'),
  body('notes').optional().isString().trim().isLength({ max: 200 }).withMessage('Nota inválida'),
  validate,
  purchaseController.create,
);

export { purchaseRouter };
