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

// El código es corto y fijo: 5 intentos por IP cada 15 minutos.
const adminCodeLimit = rateLimit({
  name: 'admin-code',
  limit: 5,
  windowMs: 15 * 60_000,
  message: 'Demasiados intentos con el código. Esperá unos minutos y volvé a probar.',
});

authRouter.post(
  '/admin',
  authenticate,
  adminCodeLimit,
  body('code').isString().isLength({ min: 1, max: 100 }).withMessage('El código es obligatorio'),
  validate,
  authController.unlockAdmin,
);

// Cada pedido manda un mail: 5 por IP cada 15 minutos.
const forgotPasswordLimit = rateLimit({
  name: 'forgot-password',
  limit: 5,
  windowMs: 15 * 60_000,
  message: 'Demasiados pedidos para cambiar la contraseña. Esperá unos minutos y volvé a probar.',
});

authRouter.post(
  '/forgot-password',
  forgotPasswordLimit,
  body('email').isEmail().withMessage('Email inválido'),
  validate,
  authController.forgotPassword,
);

const resetPasswordLimit = rateLimit({
  name: 'reset-password',
  limit: 10,
  windowMs: 15 * 60_000,
  message: 'Demasiados intentos. Esperá unos minutos y volvé a probar.',
});

authRouter.post(
  '/reset-password',
  resetPasswordLimit,
  body('token').isString().isLength({ min: 64, max: 64 }).isHexadecimal().withMessage('Enlace inválido'),
  // Misma regla que al crear usuarios.
  body('password')
    .isString()
    .isLength({ min: 6 })
    .withMessage('La contraseña debe tener al menos 6 caracteres'),
  validate,
  authController.resetPassword,
);

authRouter.get('/me', authenticate, authController.me);

export { authRouter };
