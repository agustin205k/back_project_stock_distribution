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

gpsRouter.use(authMiddleware);

const operativeRoles = roleMiddleware("admin", "employee");

gpsRouter.get(
  "/active",
  operativeRoles,
  getActiveValidator,
  validateFields,
  gpsPositionControllers.getActive,
);

gpsRouter.get(
  "/delivery/:uniqueKey",
  operativeRoles,
  getByDeliveryValidator,
  validateFields,
  gpsPositionControllers.getByDelivery,
);

gpsRouter.post(
  "/positions",
  operativeRoles,
  registerPositionValidator,
  validateFields,
  gpsPositionControllers.register,
);

export { gpsRouter };
