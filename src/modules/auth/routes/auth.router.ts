import { Router } from 'express';
import { body } from 'express-validator';
import { authenticate } from '../../../middleware/jwt.middleware';
import { rateLimit } from '../../../middleware/rateLimit.middleware';
import { validate } from '../../../middleware/validator.middleware';
import { authController } from '../controllers/auth.controller';

const authRouter = Router();

// Frena a quien prueba contraseñas: 10 intentos por IP cada 15 minutos.
const loginLimit = rateLimit({
  name: 'login',
  limit: 10,
  windowMs: 15 * 60_000,
  message: 'Demasiados intentos de inicio de sesión. Esperá unos minutos y volvé a probar.',
});

authRouter.post(
  '/login',
  loginLimit,
  body('email').isEmail().withMessage('Email inválido'),
  body('password').isString().notEmpty().withMessage('La contraseña es obligatoria'),
  validate,
  authController.login,
);

authRouter.get('/me', authenticate, authController.me);

export { authRouter };
