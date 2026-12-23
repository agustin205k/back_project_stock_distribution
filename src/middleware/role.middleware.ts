import type { RequestHandler } from "express";
import type { Role } from "../modules/user/models/user.model";

const roleMiddleware = (...allowedRoles: Role[]): RequestHandler => {
  return (req, res, next) => {
    const user = res.locals.user as {
      id: string;
      role: Role;
    } | undefined;

    if (!user) {
      res.status(401).json({
        message: "Debés iniciar sesión para acceder",
      });
      return;
    }

    if (!allowedRoles.includes(user.role)) {
      res.status(403).json({
        message: "No tenés permisos para realizar esta acción",
      });
      return;
    }

    next();
  };
};

export { roleMiddleware };