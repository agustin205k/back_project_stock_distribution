
import { body } from "express-validator";
import { ProductAsset } from "../../../shared/enums/productAsset.enum";

const ASSETS_VALID = Object.values(ProductAsset);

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

  body("asset")
    .optional({ values: "falsy" })
    .isIn(ASSETS_VALID)
    .withMessage(
      `El asset debe ser uno de: ${ASSETS_VALID.join(", ")}`,
    ),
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

  body("asset")
    .optional({ values: "falsy" })
    .isIn(ASSETS_VALID)
    .withMessage(
      `El asset debe ser uno de: ${ASSETS_VALID.join(", ")}`,
    ),
];

export {
  createProductValidator,
  actualizarProductoValidator,
};
