import { body, query } from "express-validator";
import {
  DELIVERY_DAYS,
  DELIVERY_STAGES,
} from "../models/delivery.model";

// Estructura de los items del reparto (productos y cantidades).
const validateDeliveryItems = (campo: string) => [
  body(campo)
    .isArray({ min: 1, max: 200 })
    .withMessage("items debe ser una lista con al menos un producto"),

  body(`${campo}.*.productId`)
    .isString()
    .withMessage("productId debe ser un texto")
    .trim()
    .isLength({ min: 1, max: 100 })
    .withMessage("productId no es válido"),

  body(`${campo}.*.name`)
    .isString()
    .withMessage("name debe ser un texto")
    .trim()
    .isLength({ max: 200 })
    .withMessage("name no puede superar los 200 caracteres"),

  body(`${campo}.*.price`)
    .isFloat({ min: 0 })
    .withMessage("price debe ser un número mayor o igual que cero")
    .toFloat(),

  body(`${campo}.*.salida`)
    .isInt({ min: 0 })
    .withMessage("salida debe ser un entero mayor o igual que cero")
    .toInt(),

  body(`${campo}.*.vueltaLlenos`)
    .isInt({ min: 0 })
    .withMessage("vueltaLlenos debe ser un entero mayor o igual que cero")
    .toInt(),

  body(`${campo}.*.vueltaVacios`)
    .isInt({ min: 0 })
    .withMessage("vueltaVacios debe ser un entero mayor o igual que cero")
    .toInt(),
];

const commonFields = [
  body("date")
    .matches(/^\d{4}-\d{2}-\d{2}$/)
    .withMessage("fecha debe tener formato YYYY-MM-DD"),

  body("day")
    .isIn(DELIVERY_DAYS as unknown as string[])
    .withMessage("Día de reparto no válido"),
];

const createDeliveryValidator = [
  body("uniqueKey")
    .isString()
    .withMessage("La clave única debe ser un texto")
    .trim()
    .isLength({ min: 1, max: 500 })
    .withMessage("La clave única debe tener entre 1 y 500 caracteres"),

  ...commonFields,

  body("stage")
    .isIn(DELIVERY_STAGES.filter((stage) => stage !== "finalizado"))
    .withMessage("Etapa no válida"),

  body("employee")
    .optional()
    .isString()
    .withMessage("empleado debe ser un texto")
    .trim()
    .isLength({ max: 200 })
    .withMessage("empleado no puede superar los 200 caracteres"),

  ...validateDeliveryItems("items"),
];

const saveDeliveryValidator = [
  body("revision")
    .isInt({ min: 0 })
    .withMessage("revision debe ser un entero mayor o igual que cero")
    .toInt(),

  ...commonFields,

  body("stage")
    .isIn(DELIVERY_STAGES.filter((stage) => stage !== "finalizado"))
    .withMessage("Etapa no válida"),

  ...validateDeliveryItems("items"),
];

const optionalNumber = (campo: string) =>
  body(campo)
    .optional({ values: "null" })
    .isFloat()
    .withMessage(`${campo} debe ser un número`)
    .toFloat();

const finishDeliveryValidator = [
  ...validateDeliveryItems("items"),

  optionalNumber("items.*.sold"),
  optionalNumber("items.*.registeredSold"),
  optionalNumber("items.*.soldByReturn"),
  optionalNumber("items.*.difference"),
  optionalNumber("items.*.amount"),

  body("saleTotal")
    .isFloat()
    .withMessage("totalVenta debe ser un número")
    .toFloat(),

  body("paymentMethodTotals")
    .isObject()
    .withMessage("totalesMedioPago debe ser un objeto"),

  ...[
    "efectivo",
    "transferencia",
    "fiado",
    "noMethod",
    "collectedToday",
    "toCollect",
    "grandTotal",
  ].map((campo) =>
    body(`totalesMedioPago.${campo}`)
      .isFloat()
      .withMessage(`totalesMedioPago.${campo} debe ser un número`)
      .toFloat(),
  ),

  body("hasDifferences")
    .isBoolean({ strict: true })
    .withMessage("tieneDiferencias debe ser verdadero o falso"),

  body("differenceReason")
    .optional()
    .isString()
    .withMessage("motivoDiferencia debe ser un texto")
    .isLength({ max: 200 })
    .withMessage("motivoDiferencia no puede superar los 200 caracteres"),

  body("differenceDetail")
    .optional()
    .isString()
    .withMessage("detalleDiferencia debe ser un texto")
    .isLength({ max: 1000 })
    .withMessage("detalleDiferencia no puede superar los 1000 caracteres"),
];

const listClosingsValidator = [
  query("dateFrom")
    .optional()
    .matches(/^\d{4}-\d{2}-\d{2}$/)
    .withMessage("fechaDesde debe tener formato YYYY-MM-DD"),

  query("dateTo")
    .optional()
    .matches(/^\d{4}-\d{2}-\d{2}$/)
    .withMessage("fechaHasta debe tener formato YYYY-MM-DD"),

  query("day")
    .optional()
    .isIn(DELIVERY_DAYS as unknown as string[])
    .withMessage("Día de reparto no válido"),

  query("limit")
    .optional()
    .isInt({ min: 1, max: 1000 })
    .withMessage("limit debe estar entre 1 y 1000")
    .toInt(),
];

export {
  createDeliveryValidator,
  saveDeliveryValidator,
  finishDeliveryValidator,
  listClosingsValidator,
};
