import { Router } from 'express';
import { body, param } from 'express-validator';
import { authorize } from '../../../middleware/authorize.middleware';
import { authenticate } from '../../../middleware/jwt.middleware';
import { validate } from '../../../middleware/validator.middleware';
import { PaymentMethod } from '../../../shared/enums/paymentMethod.enum';
import { UserRole } from '../../../shared/enums/role.enum';
import { MUNICIPALITY_CODES } from '../../department/helpers/department.helpers';
import { clientController } from '../controllers/client.controller';
import { clientAccountController } from '../controllers/clientAccount.controller';

const clientRouter = Router();

clientRouter.use(authenticate);

const idParam = param('id').isMongoId().withMessage('Id inválido');

/** Validaciones de los campos opcionales, compartidas entre alta y edición. */
const optionalFieldValidators = [
  body('phone').optional().isString().withMessage('Teléfono inválido'),
  body('address').optional().isString().withMessage('Dirección inválida'),
  body('lat').optional({ values: 'null' }).isFloat({ min: -90, max: 90 }).withMessage('Latitud inválida').toFloat(),
  body('lng').optional({ values: 'null' }).isFloat({ min: -180, max: 180 }).withMessage('Longitud inválida').toFloat(),
  body('municipality')
    .optional({ values: 'null' })
    .isIn(MUNICIPALITY_CODES)
    .withMessage('Municipio inválido'),
  // Departamento y zona de reparto los calcula el servidor a partir del municipio.
  body('department').not().exists().withMessage('El departamento se calcula según el municipio'),
  body('zone').not().exists().withMessage('La zona de reparto se calcula según el municipio'),
  body('creditLimit').optional().isFloat({ min: 0 }).withMessage('Límite inválido').toFloat(),
];

clientRouter.get('/', clientController.list);
// Va antes de '/:id' para que 'accounts' no se tome como un id.
clientRouter.get('/accounts', authorize(UserRole.ADMIN), clientAccountController.list);
clientRouter.get('/:id', idParam, validate, clientController.get);

clientRouter.post(
  '/',
  body('name').isString().trim().notEmpty().withMessage('El nombre es obligatorio'),
  ...optionalFieldValidators,
  validate,
  clientController.create,
);

clientRouter.patch(
  '/:id',
  authorize(UserRole.ADMIN),
  idParam,
  body('name').optional().isString().trim().notEmpty().withMessage('El nombre es obligatorio'),
  ...optionalFieldValidators,
  validate,
  clientController.update,
);

clientRouter.delete(
  '/:id',
  authorize(UserRole.ADMIN),
  idParam,
  validate,
  clientController.remove,
);

// ---------- Cuenta corriente ----------

clientRouter.get(
  '/:id/account',
  authorize(UserRole.ADMIN),
  idParam,
  validate,
  clientAccountController.get,
);

clientRouter.post(
  '/:id/movements',
  authorize(UserRole.ADMIN),
  idParam,
  body('type').isIn(['cargo', 'pago']).withMessage('Tipo inválido'),
  body('amount')
    .isFloat({ min: 0.01, max: 100_000_000 })
    .withMessage('El importe debe ser mayor a 0')
    .bail()
    .isDecimal({ decimal_digits: '0,2' })
    .withMessage('El importe puede tener hasta 2 decimales')
    .toFloat(),
  body('paymentMethod')
    .if(body('type').equals('pago'))
    .isIn([PaymentMethod.EFECTIVO, PaymentMethod.TRANSFERENCIA])
    .withMessage('Medio de pago inválido'),
  body('note').optional().isString().trim().isLength({ max: 200 }).withMessage('Nota inválida'),
  validate,
  clientAccountController.registerMovement,
);

export { clientRouter };
