import { Router } from "express";
import { inventoryControllers } from "../controllers/inventory.controller";
import {
  createMovementValidator,
  listMovementsValidator,
} from "../validators/inventory.validator";
import { validateFields } from "../../../middleware/validateFields.middleware";
import { authMiddleware } from "../../../middleware/auth.middleware";

const inventoryRouter = Router();

inventoryRouter.use(authMiddleware);

inventoryRouter.get("/", inventoryControllers.getStock);

inventoryRouter.get(
  "/movements",
  listMovementsValidator,
  validateFields,
  inventoryControllers.listMovements,
);

inventoryRouter.post(
  "/movements",
  createMovementValidator,
  validateFields,
  inventoryControllers.registerMovement,
);

export { inventoryRouter };
