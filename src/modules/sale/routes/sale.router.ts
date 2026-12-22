import { Router } from 'express';
import { body, param } from 'express-validator';
import { authorize } from '../../../middleware/authorize.middleware';
import { authenticate } from '../../../middleware/jwt.middleware';
import { validate } from '../../../middleware/validator.middleware';
import { PaymentMethod } from '../../../shared/enums/paymentMethod.enum';
import { UserRole } from '../../../shared/enums/role.enum';
import { saleController } from '../controllers/sale.controller';

const saleRouter = Router();

saleRouter.use(authenticate);

saleRouter.get('/', saleController.list);
saleRouter.get('/:id', param('id').isMongoId().withMessage('Id inválido'), validate, saleController.get);

saleRouter.post(
  '/',
  authorize(UserRole.ADMIN, UserRole.REPARTIDOR),
  body('client').isMongoId().withMessage('Cliente inválido'),
  body('items').isArray({ min: 1 }).withMessage('La venta debe tener al menos un producto'),
  body('items.*.product').isMongoId().withMessage('Producto inválido'),
  body('items.*.quantity').isInt({ min: 1 }).withMessage('Cantidad inválida').toInt(),
  body('items.*.price').isFloat({ min: 0 }).withMessage('Precio inválido').toFloat(),
  // El total se calcula en el servidor; si llega, se ignora.
  body('total').optional().isFloat({ min: 0 }).withMessage('Total inválido'),
  body('paid').optional().isFloat({ min: 0 }).withMessage('Importe cobrado inválido').toFloat(),
  body('paymentMethod').optional().isIn(Object.values(PaymentMethod)),
  // Clave que genera el front por cada intento: si la reenvía, no se duplica la venta.
  body('requestId')
    .optional()
    .isString()
    .trim()
    .isLength({ min: 1, max: 100 })
    .withMessage('Clave de la solicitud inválida'),
  validate,
  saleController.create,
);

export { saleRouter };
