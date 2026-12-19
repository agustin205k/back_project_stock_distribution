import { Router } from 'express';
import { body } from 'express-validator';
import { authorize } from '../../../middleware/authorize.middleware';
import { authenticate } from '../../../middleware/jwt.middleware';
import { validate } from '../../../middleware/validator.middleware';
import { UserRole } from '../../../shared/enums/role.enum';
import { userController } from '../controllers/user.controller';

const userRouter = Router();

userRouter.use(authenticate, authorize(UserRole.ADMIN));

userRouter.get('/', userController.list);
userRouter.get('/:id', userController.get);

userRouter.post(
  '/',
  body('name').isString().trim().notEmpty().withMessage('El nombre es obligatorio'),
  body('email').isEmail().withMessage('Email inválido'),
  body('password').isLength({ min: 6 }).withMessage('La contraseña debe tener al menos 6 caracteres'),
  body('role').isIn(Object.values(UserRole)).withMessage('Rol inválido'),
  validate,
  userController.create,
);

userRouter.patch(
  '/:id',
  body('name').optional().isString().trim().notEmpty(),
  body('email').optional().isEmail().withMessage('Email inválido'),
  body('password').optional().isLength({ min: 6 }),
  body('role').optional().isIn(Object.values(UserRole)),
  body('active').optional().isBoolean(),
  validate,
  userController.update,
);

userRouter.delete('/:id', userController.remove);

export { userRouter };
