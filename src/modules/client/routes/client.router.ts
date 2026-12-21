import { Router } from 'express';
import { body, param } from 'express-validator';
import { authorize } from '../../../middleware/authorize.middleware';
import { authenticate } from '../../../middleware/jwt.middleware';
import { validate } from '../../../middleware/validator.middleware';
import { DeliveryDay } from '../../../shared/enums/deliveryDay.enum';
import { PaymentMethod } from '../../../shared/enums/paymentMethod.enum';
import { UserRole } from '../../../shared/enums/role.enum';
import { MUNICIPALITY_CODES } from '../../department/helpers/department.helpers';
import { clientController } from '../controllers/client.controller';
import { clientAccountController } from '../controllers/clientAccount.controller';
import { clientContainerController } from '../controllers/clientContainer.controller';
import { ContainerLossReason } from '../models/clientContainer.model';

const clientRouter = Router();

clientRouter.use(authenticate);

const idParam = param('id').isMongoId().withMessage('Id inválido');

const DELIVERY_DAYS: string[] = Object.values(DeliveryDay);
const LOSS_REASONS: string[] = Object.values(ContainerLossReason);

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
  // Un solo día de reparto por cliente; null lo deja sin día. Se valida a mano porque isIn
  // revisa cada elemento de una lista y dejaría pasar ['MARTES', 'JUEVES'].
  body('deliveryDay')
    .optional({ values: 'null' })
    .custom((day: unknown) => typeof day === 'string' && DELIVERY_DAYS.includes(day))
    .withMessage('Día de reparto inválido'),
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

// ---------- Envases del cliente ----------

clientRouter.get('/:id/containers', idParam, validate, clientContainerController.get);

const quantity = (field: string) =>
  body(`items.*.${field}`)
    .optional()
    .isInt({ min: 0, max: 10_000 })
    .withMessage('Las cantidades deben ser números enteros de 0 o más')
    .toInt();

clientRouter.post(
  '/:id/containers',
  authorize(UserRole.ADMIN, UserRole.REPARTIDOR),
  idParam,
  body('stop').optional({ values: 'null' }).isMongoId().withMessage('Parada inválida'),
  body('items').isArray({ min: 1, max: 50 }).withMessage('Indicá los envases o productos de la visita'),
  // Cada ítem es un envase o un producto prestado (por ejemplo un dispenser).
  body('items.*.container').optional({ values: 'null' }).isMongoId().withMessage('Envase inválido'),
  body('items.*.product').optional({ values: 'null' }).isMongoId().withMessage('Producto inválido'),
  body('items.*').custom((item: { container?: unknown; product?: unknown }) => {
    if (!item.container === !item.product) {
      throw new Error('Cada ítem es un envase o un producto');
    }
    return true;
  }),
  quantity('delivered'),
  quantity('returned'),
  quantity('missing'),
  body('items.*.missingReason')
    .optional({ values: 'null' })
    .custom((reason: unknown) => typeof reason === 'string' && LOSS_REASONS.includes(reason))
    .withMessage('Motivo inválido'),
  body('items.*.note').optional().isString().trim().isLength({ max: 300 }).withMessage('Nota inválida'),
  // Las cantidades que no se mandan valen 0.
  body('items').customSanitizer((items: Record<string, unknown>[]) =>
    items.map((item) => ({ delivered: 0, returned: 0, missing: 0, ...item })),
  ),
  validate,
  clientContainerController.registerVisit,
);

export { clientRouter };
