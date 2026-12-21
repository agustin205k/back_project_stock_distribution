import { Router } from "express";

import { userController } from "../controllers/user.controller";
import { authMiddleware } from "../../../middleware/auth.middleware";
import { roleMiddleware } from "../../../middleware/role.middleware";
import { validateFields } from "../../../middleware/validateFields.middleware";
import { registerUserValidator } from "../validators/user.validator";

const userRouter = Router();

// Registro de empleados: sólo admin
userRouter.post(
  "/register",
  authMiddleware,
  roleMiddleware("admin"),
  registerUserValidator,
  validateFields,
  userController.register,
);

// Inicio de sesión
userRouter.post("/login", userController.login);

// Perfil de cualquier usuario autenticado
userRouter.get("/profile", authMiddleware, (req, res) => {
  res.status(200).json({
    message: "Acceso autorizado",
    user: res.locals.user,
  });
});

// Ruta exclusiva para administradores
userRouter.get(
  "/admin-only",
  authMiddleware,
  roleMiddleware("admin"),
  (req, res) => {
    res.status(200).json({
      message: "Acceso autorizado para administradores",
      user: res.locals.user,
    });
  },
);

// Listar administradores: solamente admin
userRouter.get(
  "/admins",
  authMiddleware,
  roleMiddleware("admin"),
  userController.listAdmins,
);
// Listar empleados: solamente admin
userRouter.get(
  "/employees",
  authMiddleware,
  roleMiddleware("admin"),
  userController.listEmployees,
);
// Modificar empleados: solamente admin
userRouter.put(
  "/employees/:id",
  authMiddleware,
  roleMiddleware("admin"),
  userController.updateEmployee,
);
// Dar de baja o reactivar empleados (repartidores): admin
userRouter.patch(
  "/employees/:id/status",
  authMiddleware,
  roleMiddleware("admin"),
  userController.changeEmployeeStatus,
);

// Modificar administradores: solamente admin
userRouter.put(
  "/admins/:id",
  authMiddleware,
  roleMiddleware("admin"),
  userController.updateAdmin,
);
// Activar o desactivar administradores: solamente admin
userRouter.patch(
  "/admins/:id/status",
  authMiddleware,
  roleMiddleware("admin"),
  userController.changeAdminStatus,
);
export { userRouter };
