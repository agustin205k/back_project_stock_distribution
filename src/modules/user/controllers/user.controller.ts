import type { Request, Response } from "express";
import {
  MAX_ADMIN_CODE_LENGTH,
  MIN_ADMIN_CODE_LENGTH,
} from "../helpers/adminCode.helpers";
import { userUseCases } from "../useCases/user.useCases";

const userController = {
  login: async (req: Request, res: Response): Promise<void> => {
    const { email, password } = (req.body ?? {}) as Record<string, unknown>;

    if (typeof email !== "string" || typeof password !== "string") {
      res.status(400).json({ message: "Ingresá el email y la contraseña" });
      return;
    }

    try {
      const result = await userUseCases.login(email, password);

      res.status(200).json({
        message: "Inicio de sesión correcto",
        ...result,
      });
    } catch (error) {
      if (error instanceof Error && error.message === "INVALID-CREDENTIALS") {
        res.status(401).json({
          message: "Email o contraseña incorrectos",
        });
        return;
      }

      res.status(500).json({
        message: "Error al iniciar sesión",
      });
    }
  },

  enterAdmin: async (req: Request, res: Response): Promise<void> => {
    const code: unknown = req.body?.code;

    if (typeof code !== "string" || code.trim() === "") {
      res.status(400).json({ message: "Ingresá el código de seguridad" });
      return;
    }

    try {
      const result = await userUseCases.enterAdmin(res.locals.user.id, code);

      res.status(200).json({
        message: "Acceso de administrador habilitado",
        ...result,
      });
    } catch (error) {
      const reason = error instanceof Error ? error.message : "";

      // 403 y no 401: la sesión sigue siendo válida, lo que falló es el código.
      if (reason === "INVALID-CODE") {
        res.status(403).json({ message: "Código incorrecto" });
        return;
      }

      if (reason === "TOO-MANY-ATTEMPTS") {
        res.status(429).json({
          message: "Demasiados intentos. Probá de nuevo en 15 minutos.",
        });
        return;
      }

      if (reason === "ADMIN-CODE-NOT-CONFIGURED") {
        res.status(503).json({
          message: "Todavía no hay un código de seguridad. Elegí uno para entrar.",
        });
        return;
      }

      res.status(500).json({ message: "Error al validar el código" });
    }
  },

  changeAdminCode: async (req: Request, res: Response): Promise<void> => {
    const { password, code } = (req.body ?? {}) as Record<string, unknown>;

    if (typeof password !== "string" || typeof code !== "string") {
      res.status(400).json({ message: "Ingresá la contraseña y el código" });
      return;
    }

    const newCode = code.trim();

    if (
      newCode.length < MIN_ADMIN_CODE_LENGTH ||
      newCode.length > MAX_ADMIN_CODE_LENGTH
    ) {
      res.status(400).json({
        message: `El código tiene que tener entre ${MIN_ADMIN_CODE_LENGTH} y ${MAX_ADMIN_CODE_LENGTH} caracteres`,
      });
      return;
    }

    try {
      await userUseCases.changeAdminCode(
        res.locals.user.id,
        password,
        newCode,
      );
      res.status(200).json({ message: "Código de seguridad guardado" });
    } catch (error) {
      // 403 y no 401: la sesión sigue siendo válida.
      if (error instanceof Error && error.message === "INVALID-PASSWORD") {
        res.status(403).json({ message: "La contraseña no es correcta" });
        return;
      }

      res.status(500).json({ message: "Error al guardar el código" });
    }
  },
};

export { userController };
