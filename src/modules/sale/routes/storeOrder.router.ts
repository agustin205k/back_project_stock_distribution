import { Router } from 'express';
import { body } from 'express-validator';
import { rateLimit } from '../../../middleware/rateLimit.middleware';
import { validate } from '../../../middleware/validator.middleware';
import { PaymentMethod } from '../../../shared/enums/paymentMethod.enum';
import { storeOrderController } from '../controllers/storeOrder.controller';

const storeOrderRouter = Router();

// La tienda es pública: 5 pedidos por IP cada 15 minutos alcanzan para una familia y frenan el abuso.
const storeOrderLimit = rateLimit({
  name: 'store-order',
  limit: 5,
  windowMs: 15 * 60_000,
  message: 'Recibimos muchos pedidos desde tu conexión. Esperá unos minutos o llamanos.',
});

storeOrderRouter.post(
  '/',
  storeOrderLimit,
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
