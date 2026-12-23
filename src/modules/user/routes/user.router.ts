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

// Email y contraseña: el primer paso para entrar a administración
userRouter.post("/login", loginLimit, userController.login);

// Entrar a la administración: email, contraseña y código de seguridad
userRouter.post("/admin-access", adminCodeLimit, userController.enterAdmin);

// Enlace de un solo uso para habilitar un celular de reparto
userRouter.post(
  "/delivery-link",
  authMiddleware,
  roleMiddleware("admin"),
  userController.createDeliveryLink,
);

// Abrir ese enlace: el reparto entra sin email, contraseña ni código
userRouter.post("/delivery-access", deliveryLimit, userController.enterDelivery);

// Elegir o cambiar ese código, confirmando con la contraseña de la cuenta
userRouter.post(
  "/admin-code",
  authMiddleware,
  adminCodeLimit,
  userController.changeAdminCode,
);

// Elegir el email y la contraseña por primera vez, con el enlace de un solo uso
userRouter.post("/setup", accountLimit, userController.createCredentials);

// Cambiar el email o la contraseña de la cuenta, desde administración
userRouter.post(
  "/account",
  authMiddleware,
  roleMiddleware("admin"),
  accountLimit,
  userController.changeAccount,
);

// Datos de la sesión actual
userRouter.get("/profile", authMiddleware, (req, res) => {
  res.status(200).json({
    message: "Acceso autorizado",
    user: res.locals.user,
  });
});

export { userRouter };
