
import { Router } from "express";
import { clientController } from "../controllers/client.controller";
import { authMiddleware } from "../../../middleware/auth.middleware";
import { roleMiddleware } from "../../../middleware/role.middleware";
import { uploadImageMiddleware } from "../../../middleware/upload.middleware";

const clientRouter = Router();

clientRouter.use(authMiddleware);

clientRouter.get(
  "/",
  roleMiddleware("admin", "employee"),
  clientController.list,
);

clientRouter.get(
  "/:id",
  roleMiddleware("admin", "employee"),
  clientController.findById,
);

clientRouter.post(
  "/",
  roleMiddleware("admin", "employee"),
  clientController.create,
);

clientRouter.patch(
  "/:id",
  roleMiddleware("admin", "employee"),
  clientController.update,
);

clientRouter.put(
  "/:id/photo",
  roleMiddleware("admin", "employee"),
  uploadImageMiddleware,
  clientController.changePhoto,
);

clientRouter.delete(
  "/:id/photo",
  roleMiddleware("admin", "employee"),
  clientController.removePhoto,
);

clientRouter.delete(
  "/:id",
  roleMiddleware("admin"),
  clientController.remove,
);

export { clientRouter };
