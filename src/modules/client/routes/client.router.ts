import { Router } from 'express';
import { body, param } from 'express-validator';
import { authorize } from '../../../middleware/authorize.middleware';
import { authenticate } from '../../../middleware/jwt.middleware';
import { validate } from '../../../middleware/validator.middleware';
import { UserRole } from '../../../shared/enums/role.enum';
import { clientController } from '../controllers/client.controller';

const clientRouter = Router();

clientRouter.use(authenticate);

const idParam = param('id').isMongoId().withMessage('Id inválido');

/** Validaciones de los campos opcionales, compartidas entre alta y edición. */
const optionalFieldValidators = [
  body('phone').optional().isString().withMessage('Teléfono inválido'),
  body('address').optional().isString().withMessage('Dirección inválida'),
  body('lat').optional().isFloat({ min: -90, max: 90 }).withMessage('Latitud inválida').toFloat(),
  body('lng').optional().isFloat({ min: -180, max: 180 }).withMessage('Longitud inválida').toFloat(),
  body('zone')
    .optional({ values: 'null' })
    .isString()
    .bail()
    .isMongoId()
    .withMessage('Zona inválida'),
  body('creditLimit').optional().isFloat({ min: 0 }).withMessage('Límite inválido').toFloat(),
];

clientRouter.get('/', clientController.list);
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

export { clientRouter };
