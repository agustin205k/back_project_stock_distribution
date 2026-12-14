import { body } from 'express-validator';

export const loginValidation = [
  body('email').isEmail().withMessage('Email inválido'),
  body('password').isString().notEmpty().withMessage('La contraseña es obligatoria'),
];
