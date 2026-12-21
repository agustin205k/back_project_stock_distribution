
import { body } from "express-validator";

const createProductValidator = [
  body("name")
    .isString()
    .withMessage("El nombre debe ser un texto")
    .trim()
    .notEmpty()
    .withMessage("El nombre es obligatorio"),

  body("price")
    .isFloat({ min: 0 })
    .withMessage("El precio debe ser un número mayor o igual a cero")
    .toFloat(),

  body("active")
    .optional()
    .isBoolean()
    .withMessage("Activo debe ser true o false")
    .toBoolean(),
];

const actualizarProductoValidator = [
  body("name")
    .optional()
    .isString()
    .withMessage("El nombre debe ser un texto")
    .trim()
    .notEmpty()
    .withMessage("El nombre no puede estar vacío"),

  body("price")
    .optional()
    .isFloat({ min: 0 })
    .withMessage("El precio debe ser un número mayor o igual a cero")
    .toFloat(),

  body("active")
    .optional()
    .isBoolean()
    .withMessage("Activo debe ser true o false")
    .toBoolean(),

  body("removeImage")
    .optional()
    .isBoolean()
    .withMessage("quitarImagen debe ser true o false"),
];

export {
  createProductValidator,
  actualizarProductoValidator,
};
