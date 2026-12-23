import type { RequestHandler } from "express";
import jwt from "jsonwebtoken";

const authMiddleware: RequestHandler = (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      res.status(401).json({
        message: "No se proporcionó un token de autenticación",
      });
      return;
    }

    const token = authHeader.split(" ")[1];

    const jwtKey = process.env.JWT_KEY;

    if (!jwtKey) {
      res.status(500).json({
        message: "Error de configuración del servidor",
      });
      return;
    }

    const user = jwt.verify(token, jwtKey);

    if (typeof user === "string") {
      res.status(401).json({
        message: "Token inválido",
      });
      return;
    }

    res.locals.user = {
      id: user.id,
      role: user.role,
    };

    next();
  } catch {
    res.status(401).json({
      message: "Token inválido o vencido",
    });
  }
};

export { authMiddleware };