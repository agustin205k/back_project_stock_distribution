import { Router } from 'express';
import { body } from 'express-validator';
import { authenticate } from '../../../middleware/jwt.middleware';
import { validate } from '../../../middleware/validator.middleware';
import { authController } from '../controllers/auth.controller';

const authRouter = Router();

authRouter.post(
  '/login',
  body('email').isEmail().withMessage('Email inválido'),
  body('password').isString().notEmpty().withMessage('La contraseña es obligatoria'),
  validate,
  authController.login,
);

authRouter.get('/me', authenticate, authController.me);

export { authRouter };
