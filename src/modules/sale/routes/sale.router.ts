
import { Router } from "express";
import { saleController } from "../controllers/sale.controller";
import { authMiddleware } from "../../../middleware/auth.middleware";
import { roleMiddleware } from "../../../middleware/role.middleware";

const saleRouter = Router();

saleRouter.use(authMiddleware);

saleRouter.get(
  "/",
  roleMiddleware("admin", "employee"),
  saleController.list,
);

saleRouter.get(
  "/client/:clientId",
  roleMiddleware("admin", "employee"),
  saleController.findByClient,
);

saleRouter.post(
  "/",
  roleMiddleware("admin", "employee"),
  saleController.create,
);

saleRouter.put(
  "/:id",
  roleMiddleware("admin", "employee"),
  saleController.update,
);

export { saleRouter };
