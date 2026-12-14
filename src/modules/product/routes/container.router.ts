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

containerRouter.post(
  '/',
  authorize(UserRole.ADMIN),
  body('name').isString().trim().notEmpty().withMessage('El nombre es obligatorio'),
  body('capacityLiters').isFloat({ min: 0 }).withMessage('Capacidad inválida'),
  validate,
  containerController.create,
);

containerRouter.patch('/:id', authorize(UserRole.ADMIN), containerController.update);
containerRouter.delete('/:id', authorize(UserRole.ADMIN), containerController.remove);

export { containerRouter };
