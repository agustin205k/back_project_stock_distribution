import { body } from "express-validator";

// Misma regla que el formulario de Cuentas del front.
const EMAIL_REGEX =
  /^[A-Za-z0-9._%+-]{2,20}@[A-Za-z0-9-]+(\.[A-Za-z0-9-]+)*\.[A-Za-z]{2,}$/;
const PASSWORD_REGEX = /^(?=.*\d)(?=.*[a-z])(?=.*[A-Z]).{2,20}$/;

const registerUserValidator = [
  body("name")
    .isString()
    .withMessage("El nombre debe ser un texto")
    .trim()
    .notEmpty()
    .withMessage("El nombre es obligatorio"),

  body("email")
    .isString()
    .withMessage("El correo debe ser un texto")
    .trim()
    .matches(EMAIL_REGEX)
    .withMessage(
      "El correo debe tener formato nombre@dominio.com (el nombre de 2 a 20 caracteres)",
    ),

  body("password")
    .isString()
    .withMessage("La contraseña debe ser un texto")
    .matches(PASSWORD_REGEX)
    .withMessage(
      "La contraseña debe tener de 2 a 20 caracteres, con un número, una mayúscula y una minúscula",
    ),
];

export { registerUserValidator };
