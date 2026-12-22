import { Router } from 'express';
import { body } from 'express-validator';
import { rateLimit } from '../../../middleware/rateLimit.middleware';
import { validate } from '../../../middleware/validator.middleware';
import { PaymentMethod } from '../../../shared/enums/paymentMethod.enum';
import { storeController } from '../controllers/store.controller';

const storeRouter = Router();

// Es pública: sin un límite, cualquiera podría llenar la lista de pedidos.
const orderLimit = rateLimit({
  name: 'store-order',
  limit: 10,
  windowMs: 60 * 60 * 1000,
  message: 'Hiciste muchos pedidos seguidos. Probá de nuevo más tarde.',
});

const text = (field: string, max: number, message: string) =>
  body(field).isString().bail().trim().isLength({ min: 1, max }).withMessage(message);

storeRouter.get('/products', storeController.listProducts);

storeRouter.post(
  '/orders',
  orderLimit,
  text('customerName', 80, 'El nombre es obligatorio'),
  body('customerPhone')
    .isString()
    .bail()
    .matches(/^[1-9]\d{9}$/)
    .withMessage('El teléfono no es válido'),
  text('address', 150, 'La dirección es obligatoria'),
  body('lat')
    .optional()
    .isFloat({ min: -90, max: 90 })
    .withMessage('Latitud inválida')
    .toFloat(),
  body('lng')
    .optional()
    .isFloat({ min: -180, max: 180 })
    .withMessage('Longitud inválida')
    .toFloat(),
  body('note').optional().isString().trim().isLength({ max: 200 }).withMessage('Nota inválida'),
  // Fiado no: es solo para clientes con cuenta corriente.
  body('paymentMethod')
    .isIn([PaymentMethod.EFECTIVO, PaymentMethod.TRANSFERENCIA])
    .withMessage('Medio de pago inválido'),
  body('items')
    .isArray({ min: 1, max: 50 })
    .withMessage('El pedido debe tener entre 1 y 50 productos'),
  body('items.*.product').isString().bail().isMongoId().withMessage('Producto inválido'),
  body('items.*.quantity')
    .isInt({ min: 1, max: 1000 })
    .withMessage('La cantidad debe ser un número entero entre 1 y 1000')
    .toInt(),
  validate,
  storeController.createOrder,
);

export { storeRouter };
