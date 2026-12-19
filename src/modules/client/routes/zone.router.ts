import { Router } from 'express';
import { body } from 'express-validator';
import { authorize } from '../../../middleware/authorize.middleware';
import { authenticate } from '../../../middleware/jwt.middleware';
import { validate } from '../../../middleware/validator.middleware';
import { DeliveryDay } from '../../../shared/enums/deliveryDay.enum';
import { UserRole } from '../../../shared/enums/role.enum';
import { zoneController } from '../controllers/zone.controller';

const zoneRouter = Router();

zoneRouter.use(authenticate);

zoneRouter.get('/', zoneController.list);

zoneRouter.post(
  '/',
  authorize(UserRole.ADMIN),
  body('name').isString().trim().notEmpty().withMessage('El nombre es obligatorio'),
  body('deliveryDays').optional().isArray().withMessage('deliveryDays debe ser un arreglo'),
  body('deliveryDays.*')
    .optional()
    .isIn(Object.values(DeliveryDay))
    .withMessage('Día de reparto inválido'),
  validate,
  zoneController.create,
);

zoneRouter.patch(
  '/:id',
  authorize(UserRole.ADMIN),
  body('name').optional().isString().trim().notEmpty(),
  body('deliveryDays').optional().isArray().withMessage('deliveryDays debe ser un arreglo'),
  body('deliveryDays.*')
    .optional()
    .isIn(Object.values(DeliveryDay))
    .withMessage('Día de reparto inválido'),
  validate,
  zoneController.update,
);

zoneRouter.delete('/:id', authorize(UserRole.ADMIN), zoneController.remove);

export { zoneRouter };
