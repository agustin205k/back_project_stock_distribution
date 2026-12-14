import { Router } from 'express';
import { body } from 'express-validator';
import { authorize } from '../../../middleware/authorize.middleware';
import { authenticate } from '../../../middleware/jwt.middleware';
import { validate } from '../../../middleware/validator.middleware';
import { UserRole } from '../../../shared/enums/role.enum';
import { clientController } from '../controllers/client.controller';

const clientRouter = Router();

clientRouter.use(authenticate);

clientRouter.get('/', clientController.list);
clientRouter.get('/:id', clientController.get);

clientRouter.post(
  '/',
  body('name').isString().trim().notEmpty().withMessage('El nombre es obligatorio'),
  body('phone').optional().isString(),
  body('address').optional().isString(),
  body('lat').optional().isFloat(),
  body('lng').optional().isFloat(),
  validate,
  clientController.create,
);

clientRouter.patch(
  '/:id',
  authorize(UserRole.ADMIN),
  body('name').optional().isString().trim().notEmpty(),
  body('phone').optional().isString(),
  validate,
  clientController.update,
);

clientRouter.delete('/:id', authorize(UserRole.ADMIN), clientController.remove);

export { clientRouter };
