import { body, query } from "express-validator";
import {
  ACCOUNT_MOVEMENT_TYPES,
  PAYMENT_METHODS,
} from "../models/accountMovement.model";

const createMovementValidator = [
  body("clientId")
    .isString()
    .withMessage("El identificador del cliente debe ser un texto")
    .trim()
    .isLength({ min: 1, max: 100 })
    .withMessage("El identificador del cliente no es válido"),

  body("date")
    .matches(/^\d{4}-\d{2}-\d{2}$/)
    .withMessage("fecha debe tener formato YYYY-MM-DD"),

  body("type")
    .isIn(ACCOUNT_MOVEMENT_TYPES as unknown as string[])
    .withMessage("Tipo de movimiento no válido"),

  body("amount")
    .isFloat({ gt: 0 })
    .withMessage("El importe debe ser un número mayor que cero")
    .toFloat(),

  body("paymentMethod")
    .optional()
    .isIn(PAYMENT_METHODS as unknown as string[])
    .withMessage("Medio de pago no válido"),

  body("transferAlias")
    .optional()
    .isString()
    .withMessage("El alias debe ser un texto")
    .trim()
    .isLength({ max: 60 })
    .withMessage("El alias no es válido"),

  body("description")
    .isString()
    .withMessage("La descripción debe ser un texto")
    .trim()
    .isLength({ min: 1, max: 500 })
    .withMessage("La descripción debe tener entre 1 y 500 caracteres"),

  body("reference")
    .optional()
    .isString()
    .withMessage("La referencia debe ser un texto")
    .trim()
    .isLength({ max: 400 })
    .withMessage("La referencia no puede superar los 400 caracteres"),

  body("uniqueKey")
    .isString()
    .withMessage("La clave única debe ser un texto")
    .trim()
    .isLength({ min: 1, max: 500 })
    .withMessage("La clave única debe tener entre 1 y 500 caracteres"),
];

const listMovementsValidator = [
  query("clientId")
    .optional()
    .isString()
    .withMessage("El identificador del cliente debe ser un texto")
    .trim()
    .isLength({ min: 1, max: 100 })
    .withMessage("El identificador del cliente no es válido"),

  query("dateFrom")
    .optional()
    .matches(/^\d{4}-\d{2}-\d{2}$/)
    .withMessage("fechaDesde debe tener formato YYYY-MM-DD"),

  query("dateTo")
    .optional()
    .matches(/^\d{4}-\d{2}-\d{2}$/)
    .withMessage("fechaHasta debe tener formato YYYY-MM-DD"),

  query("limit")
    .optional()
    .isInt({ min: 1, max: 1000 })
    .withMessage("limit debe estar entre 1 y 1000")
    .toInt(),
];

export { createMovementValidator, listMovementsValidator };
