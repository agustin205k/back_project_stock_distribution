import { Router } from 'express';
import { body, param } from 'express-validator';
import { authorize } from '../../../middleware/authorize.middleware';
import { authenticate } from '../../../middleware/jwt.middleware';
import { validate } from '../../../middleware/validator.middleware';
import { DeliveryDay } from '../../../shared/enums/deliveryDay.enum';
import { UserRole } from '../../../shared/enums/role.enum';
import { MUNICIPALITY_CODES } from '../../department/helpers/department.helpers';
import { zoneController } from '../controllers/zone.controller';

const zoneRouter = Router();

zoneRouter.use(authenticate);

zoneRouter.get('/', zoneController.list);

// Días de reparto de un municipio o comuna: crea su configuración si no existe.
zoneRouter.put(
  '/municipality/:code',
  authorize(UserRole.ADMIN),
  param('code').isIn(MUNICIPALITY_CODES).withMessage('Municipio inválido'),
  body('deliveryDays').optional().isArray().withMessage('deliveryDays debe ser un arreglo'),
  body('deliveryDays.*').isIn(Object.values(DeliveryDay)).withMessage('Día de reparto inválido'),
  body('color').optional().isHexColor().withMessage('Color inválido'),
  body('active').optional().isBoolean().withMessage('Estado inválido').toBoolean(),
  validate,
  zoneController.saveForMunicipality,
);

// Solo para borrar zonas viejas, cargadas a mano antes de usar municipios.
zoneRouter.delete(
  '/:id',
  authorize(UserRole.ADMIN),
  param('id').isMongoId().withMessage('Id inválido'),
  validate,
  zoneController.remove,
);

export { zoneRouter };
