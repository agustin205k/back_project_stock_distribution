import { Router } from "express";

import { userController } from "../controllers/user.controller";
import { authMiddleware } from "../../../middleware/auth.middleware";
import { roleMiddleware } from "../../../middleware/role.middleware";
import { rateLimit } from "../../../middleware/rateLimit.middleware";

const userRouter = Router();

const loginLimit = rateLimit({
  name: "login",
  limit: 10,
  windowMs: 15 * 60 * 1000,
  message: "Demasiados intentos de ingreso. Probá de nuevo en unos minutos.",
});

const adminCodeLimit = rateLimit({
  name: "admin-code",
  limit: 10,
  windowMs: 15 * 60 * 1000,
  message: "Demasiados intentos. Probá de nuevo en unos minutos.",
});

const accountLimit = rateLimit({
  name: "account",
  limit: 10,
  windowMs: 15 * 60 * 1000,
  message: "Demasiados intentos. Probá de nuevo en unos minutos.",
});

const deliveryLimit = rateLimit({
  name: "delivery-access",
  limit: 20,
  windowMs: 15 * 60 * 1000,
  message: "Demasiados intentos. Probá de nuevo en unos minutos.",
});

userRouter.post("/login", loginLimit, userController.login);

userRouter.post("/admin-access", adminCodeLimit, userController.enterAdmin);

userRouter.post(
  "/delivery-link",
  authMiddleware,
  roleMiddleware("admin"),
  userController.createDeliveryLink,
);

userRouter.post("/delivery-access", deliveryLimit, userController.enterDelivery);

userRouter.post(
  "/admin-code",
  authMiddleware,
  adminCodeLimit,
  userController.changeAdminCode,
);

userRouter.post("/setup", accountLimit, userController.createCredentials);

userRouter.post(
  "/account",
  authMiddleware,
  roleMiddleware("admin"),
  accountLimit,
  userController.changeAccount,
);

userRouter.get("/profile", authMiddleware, (req, res) => {
  res.status(200).json({
    message: "Acceso autorizado",
    user: res.locals.user,
  });
});

export { userRouter };
