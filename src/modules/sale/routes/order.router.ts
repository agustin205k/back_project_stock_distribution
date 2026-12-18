import { Router } from 'express';
import { body } from 'express-validator';
import { authorize } from '../../../middleware/authorize.middleware';
import { authenticate } from '../../../middleware/jwt.middleware';
import { validate } from '../../../middleware/validator.middleware';
import { OrderStatus } from '../../../shared/enums/orderStatus.enum';
import { PaymentMethod } from '../../../shared/enums/paymentMethod.enum';
import { UserRole } from '../../../shared/enums/role.enum';
import { orderController } from '../controllers/order.controller';

const orderRouter = Router();

orderRouter.use(authenticate);

orderRouter.get('/', orderController.list);
orderRouter.get('/:id', orderController.get);

orderRouter.post(
  '/',
  body('customerPhone').isString().trim().notEmpty().withMessage('El teléfono es obligatorio'),
  body('items').isArray({ min: 1 }).withMessage('El pedido debe tener al menos un producto'),
  body('paymentMethod')
    .optional({ values: 'falsy' })
    .isIn([PaymentMethod.EFECTIVO, PaymentMethod.TRANSFERENCIA])
    .withMessage('Método de pago inválido'),
  validate,
  orderController.create,
);

orderRouter.patch(
  '/:id/status',
  authorize(UserRole.ADMIN),
  body('status').isIn(Object.values(OrderStatus)).withMessage('Estado inválido'),
  validate,
  orderController.updateStatus,
);

orderRouter.patch(
  '/:id',
  authorize(UserRole.ADMIN),
  body('customerPhone').isString().trim().notEmpty().withMessage('El teléfono es obligatorio'),
  validate,
  orderController.updatePhone,
);

orderRouter.delete('/:id', authorize(UserRole.ADMIN), orderController.remove);

export { orderRouter };
