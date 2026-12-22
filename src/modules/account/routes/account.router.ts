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

// Todas las rutas requieren iniciar sesión.
accountsRouter.use(authMiddleware);

// Consultar todos los movimientos de cuenta (filtros opcionales).
accountsRouter.get(
  "/",
  roleMiddleware("admin", "employee"),
  listMovementsValidator,
  validateFields,
  accountMovementControllers.list,
);

// Consultar los movimientos de un cliente.
accountsRouter.get(
  "/client/:clientId",
  roleMiddleware("admin", "employee"),
  accountMovementControllers.listByClient,
);

// Registrar un movimiento (deuda, pago o venta cobrada).
accountsRouter.post(
  "/",
  roleMiddleware("admin", "employee"),
  createMovementValidator,
  validateFields,
  accountMovementControllers.register,
);

export { accountsRouter };
