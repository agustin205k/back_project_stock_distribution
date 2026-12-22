
import { Router } from "express";
import { productControllers } from "../controllers/product.controller";
import {
  createProductValidator,
  actualizarProductoValidator,
} from "../validators/product.validator";
import { validateFields } from "../../../middleware/validateFields.middleware";
import { authMiddleware } from "../../../middleware/auth.middleware";
import { roleMiddleware } from "../../../middleware/role.middleware";
import { uploadImageMiddleware } from "../../../middleware/upload.middleware";

const productRouter = Router();

// Todas las rutas de productos requieren iniciar sesión.
productRouter.use(authMiddleware);

// Consultar productos: también los empleados (necesitan iniciar el reparto).
productRouter.get(
  "/",
  roleMiddleware("admin", "employee"),
  productControllers.list,
);

// El resto de las operaciones: solamente administradores.
productRouter.use(roleMiddleware("admin"));

productRouter.post(
  "/",
  uploadImageMiddleware,
  createProductValidator,
  validateFields,
  productControllers.create,
);

productRouter.get("/:id", productControllers.getById);

productRouter.patch(
  "/:id",
  uploadImageMiddleware,
  actualizarProductoValidator,
  validateFields,
  productControllers.update,
);

productRouter.delete("/:id", productControllers.delete);

export { productRouter };
