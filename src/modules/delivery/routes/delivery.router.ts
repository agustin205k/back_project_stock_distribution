import { Router } from "express";
import { deliveryControllers } from "../controllers/delivery.controller";
import {
  createDeliveryValidator,
  saveDeliveryValidator,
  finishDeliveryValidator,
  listClosingsValidator,
} from "../validators/delivery.validator";
import { validateFields } from "../../../middleware/validateFields.middleware";
import { authMiddleware } from "../../../middleware/auth.middleware";
import { roleMiddleware } from "../../../middleware/role.middleware";

const deliveryRouter = Router();

// Todas las rutas requieren iniciar sesión.
deliveryRouter.use(authMiddleware);

// Política vigente (2026-11-15): el empleado opera Reparto completo.
const operativeRoles = roleMiddleware("admin", "employee");

// Reparto activo (se declara antes que las rutas con :id).
deliveryRouter.get("/active", operativeRoles, deliveryControllers.getActive);

// Cierres históricos.
deliveryRouter.get(
  "/",
  operativeRoles,
  listClosingsValidator,
  validateFields,
  deliveryControllers.listClosings,
);

// Crear el reparto activo (idempotente por claveUnica).
deliveryRouter.post(
  "/",
  operativeRoles,
  createDeliveryValidator,
  validateFields,
  deliveryControllers.create,
);

// Guardar el estado del reparto activo (control de revisión).
deliveryRouter.patch(
  "/:id",
  operativeRoles,
  saveDeliveryValidator,
  validateFields,
  deliveryControllers.save,
);

// Finalizar el reparto y guardar el cierre (idempotente).
deliveryRouter.post(
  "/:id/finish",
  operativeRoles,
  finishDeliveryValidator,
  validateFields,
  deliveryControllers.finish,
);

export { deliveryRouter };
