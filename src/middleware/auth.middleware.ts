import type { RequestHandler } from "express";
import jwt from "jsonwebtoken";

const authMiddleware: RequestHandler = (req, res, next) => {
  try {
    // Buscamos el encabezado Authorization
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      res.status(401).json({
        message: "No se proporcionó un token de autenticación",
      });
      return;
    }

    // Extraemos el token
    const token = authHeader.split(" ")[1];

    // Obtenemos la clave secreta
    const jwtKey = process.env.JWT_KEY;

    if (!jwtKey) {
      res.status(500).json({
        message: "Error de configuración del servidor",
      });
      return;
    }

    // Verificamos que el token sea válido
    const user = jwt.verify(token, jwtKey);

    if (typeof user === "string") {
      res.status(401).json({
        message: "Token inválido",
      });
      return;
    }

    // Guardamos los datos del usuario para las siguientes funciones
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