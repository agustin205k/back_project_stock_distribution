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

deliveryRouter.use(authMiddleware);

const operativeRoles = roleMiddleware("admin", "employee");

deliveryRouter.get("/active", operativeRoles, deliveryControllers.getActive);

deliveryRouter.get(
  "/",
  operativeRoles,
  listClosingsValidator,
  validateFields,
  deliveryControllers.listClosings,
);

deliveryRouter.post(
  "/",
  operativeRoles,
  createDeliveryValidator,
  validateFields,
  deliveryControllers.create,
);

deliveryRouter.patch(
  "/:id",
  operativeRoles,
  saveDeliveryValidator,
  validateFields,
  deliveryControllers.save,
);

deliveryRouter.post(
  "/:id/finish",
  operativeRoles,
  finishDeliveryValidator,
  validateFields,
  deliveryControllers.finish,
);

export { deliveryRouter };
