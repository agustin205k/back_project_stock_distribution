import { Router } from 'express';
import { body } from 'express-validator';
import { validate } from '../../../middleware/validator.middleware';
import { PaymentMethod } from '../../../shared/enums/paymentMethod.enum';
import { storeOrderController } from '../controllers/storeOrder.controller';

const storeOrderRouter = Router();

storeOrderRouter.post(
  '/',
  body('customerName').isString().trim().notEmpty().withMessage('El nombre es obligatorio'),
  body('customerPhone').optional({ values: 'falsy' }).isString().trim(),
  body('address').optional({ values: 'falsy' }).isString().trim(),
  body('lat')
    .optional({ values: 'null' })
    .isFloat({ min: -90, max: 90 })
    .withMessage('Latitud inválida'),
  body('lng')
    .optional({ values: 'null' })
    .isFloat({ min: -180, max: 180 })
    .withMessage('Longitud inválida'),
  body('note').optional({ values: 'falsy' }).isString().trim(),
  body('paymentMethod')
    .optional({ values: 'falsy' })
    .isIn([PaymentMethod.EFECTIVO, PaymentMethod.TRANSFERENCIA])
    .withMessage('Método de pago inválido'),
  body('items').isArray({ min: 1 }).withMessage('El pedido debe tener al menos un producto'),
  body('items.*.product').isMongoId().withMessage('Producto inválido'),
  body('items.*.quantity').isInt({ min: 1 }).withMessage('Cantidad inválida'),
  validate,
  storeOrderController.create,
);

export { storeOrderRouter };
