import { Router } from "express";
import { gpsPositionControllers } from "../controllers/gpsPosition.controller";
import {
  registerPositionValidator,
  getActiveValidator,
  getByDeliveryValidator,
} from "../validators/gpsPosition.validator";
import { validateFields } from "../../../middleware/validateFields.middleware";
import { authMiddleware } from "../../../middleware/auth.middleware";
import { roleMiddleware } from "../../../middleware/role.middleware";

const gpsRouter = Router();

// Todas las rutas requieren iniciar sesión.
gpsRouter.use(authMiddleware);

// Mismos roles que Reparto: el empleado opera el reparto completo.
const operativeRoles = roleMiddleware("admin", "employee");

// Recorrido del reparto activo.
gpsRouter.get(
  "/active",
  operativeRoles,
  getActiveValidator,
  validateFields,
  gpsPositionControllers.getActive,
);

// Recorrido de un reparto en particular (historial).
gpsRouter.get(
  "/delivery/:uniqueKey",
  operativeRoles,
  getByDeliveryValidator,
  validateFields,
  gpsPositionControllers.getByDelivery,
);

// Guardar una posición del camión en el reparto activo.
gpsRouter.post(
  "/positions",
  operativeRoles,
  registerPositionValidator,
  validateFields,
  gpsPositionControllers.register,
);

export { gpsRouter };
