
import { Router } from "express";
import { saleController } from "../controllers/sale.controller";
import { authMiddleware } from "../../../middleware/auth.middleware";
import { roleMiddleware } from "../../../middleware/role.middleware";

const saleRouter = Router();

// Todas las rutas requieren iniciar sesión.
saleRouter.use(authMiddleware);

// Consultar todas las visitas y ventas.
saleRouter.get(
  "/",
  roleMiddleware("admin", "employee"),
  saleController.list,
);

// Consultar el historial de un cliente.
saleRouter.get(
  "/client/:clientId",
  roleMiddleware("admin", "employee"),
  saleController.findByClient,
);

// Registrar visitas y ventas.
saleRouter.post(
  "/",
  roleMiddleware("admin", "employee"),
  saleController.create,
);

// Actualizar una visita que todavía no tiene compra registrada.
saleRouter.put(
  "/:id",
  roleMiddleware("admin", "employee"),
  saleController.update,
);

export { saleRouter };
