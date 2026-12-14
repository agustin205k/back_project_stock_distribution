import { Router } from 'express';
import { body } from 'express-validator';
import { authorize } from '../../../middleware/authorize.middleware';
import { authenticate } from '../../../middleware/jwt.middleware';
import { validate } from '../../../middleware/validator.middleware';
import { UserRole } from '../../../shared/enums/role.enum';
import { inventoryController } from '../controllers/inventory.controller';

const inventoryRouter = Router();

inventoryRouter.use(authenticate);

inventoryRouter.get('/', inventoryController.list);

inventoryRouter.post(
  '/movements',
  authorize(UserRole.ADMIN),
  body('type').isIn(['ingreso', 'egreso', 'ajuste']).withMessage('Tipo inválido'),
  body('articleType').isIn(['product', 'container']).withMessage('Artículo inválido'),
  body('article').isMongoId().withMessage('Artículo inválido'),
  body('quantity').isFloat().withMessage('Cantidad inválida'),
  validate,
  inventoryController.create,
);

export { inventoryRouter };
