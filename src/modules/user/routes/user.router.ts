import { Router } from "express";

import { userController } from "../controllers/user.controller";
import { authMiddleware } from "../../../middleware/auth.middleware";
import { rateLimit } from "../../../middleware/rateLimit.middleware";

const userRouter = Router();

const loginLimit = rateLimit({
  name: "login",
  limit: 10,
  windowMs: 15 * 60 * 1000,
  message: "Demasiados intentos de ingreso. Probá de nuevo en unos minutos.",
});

// Inicio de sesión
userRouter.post("/login", loginLimit, userController.login);

// Entrar a la administración con el código de seguridad
userRouter.post("/admin-access", authMiddleware, userController.enterAdmin);

// Datos de la sesión actual
userRouter.get("/profile", authMiddleware, (req, res) => {
  res.status(200).json({
    message: "Acceso autorizado",
    user: res.locals.user,
  });
});

export { userRouter };
