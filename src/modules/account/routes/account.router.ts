import { Router } from "express";
import { accountMovementControllers } from "../controllers/accountMovement.controller";
import {
  createMovementValidator,
  listMovementsValidator,
} from "../validators/accountMovement.validator";
import { validateFields } from "../../../middleware/validateFields.middleware";
import { authMiddleware } from "../../../middleware/auth.middleware";
import { roleMiddleware } from "../../../middleware/role.middleware";

const accountsRouter = Router();

accountsRouter.use(authMiddleware);

accountsRouter.get(
  "/",
  roleMiddleware("admin", "employee"),
  listMovementsValidator,
  validateFields,
  accountMovementControllers.list,
);

accountsRouter.get(
  "/client/:clientId",
  roleMiddleware("admin", "employee"),
  accountMovementControllers.listByClient,
);

accountsRouter.post(
  "/",
  roleMiddleware("admin", "employee"),
  createMovementValidator,
  validateFields,
  accountMovementControllers.register,
);

export { accountsRouter };
