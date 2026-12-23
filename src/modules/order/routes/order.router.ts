import { Router } from 'express';
import { body, param } from 'express-validator';
import { authMiddleware } from '../../../middleware/auth.middleware';
import { roleMiddleware } from '../../../middleware/role.middleware';
import { validate } from '../../../middleware/validator.middleware';
import { OrderStatus } from '../../../shared/enums/orderStatus.enum';
import { PaymentMethod } from '../../../shared/enums/paymentMethod.enum';
import { orderController } from '../controllers/order.controller';

const orderRouter = Router();

// Los pedidos de la tienda los acepta o rechaza el reparto, según la zona.
orderRouter.use(authMiddleware, roleMiddleware('admin', 'employee'));

orderRouter.get('/', orderController.list);

orderRouter.post(
  '/',
  roleMiddleware('admin'),
  body('client')
    .optional({ values: 'null' })
    .isString()
    .bail()
    .isMongoId()
    .withMessage('Cliente inválido'),
  body('items')
    .isArray({ min: 1, max: 50 })
    .withMessage('El pedido debe tener entre 1 y 50 productos'),
  body('items.*.product').isString().bail().isMongoId().withMessage('Producto inválido'),
  body('items.*.quantity')
    .isInt({ min: 1, max: 100_000 })
    .withMessage('La cantidad debe ser un número entero mayor a 0')
    .toInt(),
  body('paymentMethod').isIn(Object.values(PaymentMethod)).withMessage('Medio de pago inválido'),
  body('note').optional().isString().trim().isLength({ max: 200 }).withMessage('Nota inválida'),
  validate,
  orderController.create,
);

orderRouter.patch(
  '/:id/status',
  param('id').isMongoId().withMessage('Id inválido'),
  body('status').isIn(Object.values(OrderStatus)).withMessage('Estado inválido'),
  validate,
  orderController.changeStatus,
);

export { orderRouter };
