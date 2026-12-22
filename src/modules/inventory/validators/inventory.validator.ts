import { body, query } from "express-validator";
import { SKUS, MOVEMENT_TYPES } from "../models/stockMovement.model";

const createMovementValidator = [
  body("type")
    .isIn(MOVEMENT_TYPES as unknown as string[])
    .withMessage("Tipo de movimiento no válido"),

  body("sku")
    .isIn(SKUS as unknown as string[])
    .withMessage("SKU no válido"),

  body("quantity")
    .isInt()
    .withMessage("La cantidad debe ser un número entero")
    .toInt(),

  body("origin")
    .optional()
    .isString()
    .withMessage("El origen debe ser un texto")
    .trim()
    .isLength({ max: 100 })
    .withMessage("El origen no puede superar los 100 caracteres"),

  body("destination")
    .optional()
    .isString()
    .withMessage("El destino debe ser un texto")
    .trim()
    .isLength({ max: 100 })
    .withMessage("El destino no puede superar los 100 caracteres"),

  body("reason")
    .optional()
    .isString()
    .withMessage("El motivo debe ser un texto")
    .trim()
    .isLength({ max: 500 })
    .withMessage("El motivo no puede superar los 500 caracteres"),

  body("requestId")
    .optional()
    .isString()
    .withMessage("El solicitudId debe ser un texto")
    .trim()
    .isLength({ min: 1, max: 100 })
    .withMessage("El solicitudId debe tener entre 1 y 100 caracteres"),

  body("compensates")
    .optional()
    .isMongoId()
    .withMessage("El identificador del movimiento a compensar no es válido"),

  body("clientId")
    .optional()
    .isMongoId()
    .withMessage("El identificador del cliente no es válido"),
];

const listMovementsValidator = [
  query("sku")
    .optional()
    .isIn(SKUS as unknown as string[])
    .withMessage("SKU no válido"),

  query("type")
    .optional()
    .isIn(MOVEMENT_TYPES as unknown as string[])
    .withMessage("Tipo de movimiento no válido"),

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
    .isInt({ min: 1, max: 500 })
    .withMessage("limit debe estar entre 1 y 500")
    .toInt(),
];

export { createMovementValidator, listMovementsValidator };
