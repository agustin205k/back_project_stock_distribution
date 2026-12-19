import { Router } from 'express';
import { body, param } from 'express-validator';
import { authorize } from '../../../middleware/authorize.middleware';
import { authenticate } from '../../../middleware/jwt.middleware';
import { validate } from '../../../middleware/validator.middleware';
import { PaymentMethod } from '../../../shared/enums/paymentMethod.enum';
import { UserRole } from '../../../shared/enums/role.enum';
import { supplierController } from '../controllers/supplier.controller';

const supplierRouter = Router();

supplierRouter.use(authenticate, authorize(UserRole.ADMIN));

const idParam = param('id').isMongoId().withMessage('Id inválido');

/** Validaciones de los campos opcionales, compartidas entre alta y edición. */
const optionalFieldValidators = [
  body('contactName').optional().isString().trim().withMessage('Contacto inválido'),
  body('phone').optional().isString().trim().withMessage('Teléfono inválido'),
  body('email')
    .optional({ values: 'falsy' })
    .isString()
    .bail()
    .isEmail()
    .withMessage('Email inválido'),
  body('address').optional().isString().trim().withMessage('Dirección inválida'),
  body('productsSupplied').optional().isArray().withMessage('productsSupplied debe ser un arreglo'),
  body('productsSupplied.*').isString().trim().notEmpty().withMessage('Producto inválido'),
];

supplierRouter.get('/', supplierController.list);
supplierRouter.get('/:id', idParam, validate, supplierController.get);

supplierRouter.post(
  '/',
  body('name').isString().trim().notEmpty().withMessage('El nombre es obligatorio'),
  ...optionalFieldValidators,
  validate,
  supplierController.create,
);

supplierRouter.patch(
  '/:id',
  idParam,
  body('name').optional().isString().trim().notEmpty().withMessage('El nombre es obligatorio'),
  body('isActive').optional().isBoolean({ strict: true }).withMessage('Valor inválido'),
  ...optionalFieldValidators,
  validate,
  supplierController.update,
);

// ---------- Cuenta corriente ----------

supplierRouter.get('/:id/account', idParam, validate, supplierController.getAccount);

supplierRouter.post(
  '/:id/payments',
  idParam,
  body('amountCents')
    .isInt({ min: 1, max: 10_000_000_000 })
    .withMessage('El importe debe ser un entero en centavos mayor a 0')
    .toInt(),
  body('paymentMethod')
    .isIn([PaymentMethod.EFECTIVO, PaymentMethod.TRANSFERENCIA])
    .withMessage('Medio de pago inválido'),
  body('notes').optional().isString().trim().isLength({ max: 200 }).withMessage('Nota inválida'),
  validate,
  supplierController.registerPayment,
);

export { supplierRouter };
