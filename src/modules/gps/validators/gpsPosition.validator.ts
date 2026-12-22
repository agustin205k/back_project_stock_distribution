import { body, param, query } from "express-validator";

const registerPositionValidator = [
  body("lat")
    .isFloat({ min: -90, max: 90 })
    .withMessage("lat debe ser un número entre -90 y 90")
    .toFloat(),

  body("lng")
    .isFloat({ min: -180, max: 180 })
    .withMessage("lng debe ser un número entre -180 y 180")
    .toFloat(),

  body("precision")
    .optional({ values: "null" })
    .isFloat({ min: 0 })
    .withMessage("precision debe ser un número mayor o igual que cero")
    .toFloat(),

  body("speed")
    .optional({ values: "null" })
    .isFloat({ min: 0, max: 400 })
    .withMessage("velocidad debe ser un número entre 0 y 400")
    .toFloat(),

  body("recordedAt")
    .optional({ values: "null" })
    .isISO8601()
    .withMessage("registradoEn debe ser una fecha ISO 8601")
    .toDate(),
];

const getActiveValidator = [
  query("limit")
    .optional()
    .isInt({ min: 1, max: 2000 })
    .withMessage("limite debe ser un entero entre 1 y 2000")
    .toInt(),
];

const getByDeliveryValidator = [
  param("uniqueKey")
    .isString()
    .withMessage("La clave del reparto debe ser un texto")
    .trim()
    .isLength({ min: 1, max: 500 })
    .withMessage("La clave del reparto debe tener entre 1 y 500 caracteres"),

  query("limit")
    .optional()
    .isInt({ min: 1, max: 5000 })
    .withMessage("limite debe ser un entero entre 1 y 5000")
    .toInt(),
];

export {
  registerPositionValidator,
  getActiveValidator,
  getByDeliveryValidator,
};
