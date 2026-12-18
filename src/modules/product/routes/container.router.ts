import { Router } from 'express';
import { body } from 'express-validator';
import { authorize } from '../../../middleware/authorize.middleware';
import { authenticate } from '../../../middleware/jwt.middleware';
import { validate } from '../../../middleware/validator.middleware';
import { UserRole } from '../../../shared/enums/role.enum';
import { containerController } from '../controllers/container.controller';

const containerRouter = Router();

containerRouter.use(authenticate);

containerRouter.get('/', containerController.list);

const stockValidators = [
  body('type').optional().isIn(['soda', 'bidon']).withMessage('Tipo de envase inválido'),
  body('gasPerUnit').optional().isFloat({ min: 0 }).withMessage('Consumo de gas inválido'),
  body('emptyStock').optional().isInt({ min: 0 }).withMessage('Stock de vacíos inválido'),
  body('fullStock').optional().isInt({ min: 0 }).withMessage('Stock de llenos inválido'),
  body('truckStock').optional().isInt({ min: 0 }).withMessage('Stock en camión inválido'),
  body('cost').optional().isFloat({ min: 0 }).withMessage('Costo inválido'),
];

containerRouter.get('/:id', containerController.get);

containerRouter.post(
  '/',
  authorize(UserRole.ADMIN),
  body('name').isString().trim().notEmpty().withMessage('El nombre es obligatorio'),
  body('capacityLiters').isFloat({ min: 0 }).withMessage('Capacidad inválida'),
  ...stockValidators,
  validate,
  containerController.create,
);

containerRouter.patch(
  '/:id',
  authorize(UserRole.ADMIN),
  body('name').optional().isString().trim().notEmpty().withMessage('El nombre es obligatorio'),
  body('capacityLiters').optional().isFloat({ min: 0 }).withMessage('Capacidad inválida'),
  ...stockValidators,
  validate,
  containerController.update,
);
containerRouter.delete('/:id', authorize(UserRole.ADMIN), containerController.remove);

export { containerRouter };
