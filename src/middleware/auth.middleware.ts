import type { RequestHandler } from "express";
import jwt from "jsonwebtoken";

import { usersServices } from "../modules/user/services/user.service";

const authMiddleware: RequestHandler = async (req, res, next) => {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    res.status(401).json({
      message: "No se proporcionó un token de autenticación",
    });
    return;
  }

  const jwtKey = process.env.JWT_KEY;

  if (!jwtKey) {
    res.status(500).json({
      message: "Error de configuración del servidor",
    });
    return;
  }

  let user: string | jwt.JwtPayload;

  try {
    user = jwt.verify(authHeader.split(" ")[1]!, jwtKey);
  } catch {
    res.status(401).json({
      message: "Token inválido o vencido",
    });
    return;
  }

  if (typeof user === "string") {
    res.status(401).json({
      message: "Token inválido",
    });
    return;
  }

  try {
    if (
      user.role === "employee" &&
      !(await usersServices.isActiveEmployee(user.id))
    ) {
      res.status(401).json({
        message: "Tu acceso no está habilitado. Ingresá de nuevo.",
      });
      return;
    }
  } catch (error) {
    next(error);
    return;
  }

  res.locals.user = {
    id: user.id,
    role: user.role,
  };

  next();
};

export { authMiddleware };
