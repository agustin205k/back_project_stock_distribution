import type { Request, Response } from "express";
import { isValidObjectId } from "mongoose";
import { isDuplicateError } from "../../../shared/utils/withTransaction";
import {
  isValidEmail,
  isValidPassword,
  isValidUsername,
} from "../helpers/account.helpers";
import {
  MAX_ADMIN_CODE_LENGTH,
  MIN_ADMIN_CODE_LENGTH,
} from "../helpers/adminCode.helpers";
import { userUseCases } from "../useCases/user.useCases";

const PASSWORD_RULES =
  "La contraseña tiene que tener de 8 a 20 caracteres, con una mayúscula, una minúscula y un número";

const userController = {
  login: async (req: Request, res: Response): Promise<void> => {
    const { user, password } = (req.body ?? {}) as Record<string, unknown>;

    if (typeof user !== "string" || typeof password !== "string") {
      res.status(400).json({ message: "Ingresá el usuario y la contraseña" });
      return;
    }

    try {
      const result = await userUseCases.login(user, password);

      res.status(200).json({
        message: "Inicio de sesión correcto",
        ...result,
      });
    } catch (error) {
      if (error instanceof Error && error.message === "INVALID-CREDENTIALS") {
        res.status(401).json({
          message: "Usuario o contraseña incorrectos",
        });
        return;
      }

      res.status(500).json({
        message: "Error al iniciar sesión",
      });
    }
  },

  enterAdmin: async (req: Request, res: Response): Promise<void> => {
    const { email, password, code } = (req.body ?? {}) as Record<
      string,
      unknown
    >;

    if (typeof email !== "string" || typeof password !== "string") {
      res.status(400).json({ message: "Ingresá el email y la contraseña" });
      return;
    }

    if (typeof code !== "string" || code.trim() === "") {
      res.status(400).json({ message: "Ingresá el código de seguridad" });
      return;
    }

    try {
      const result = await userUseCases.enterAdmin(email, password, code);

      res.status(200).json({
        message: "Acceso de administrador habilitado",
        ...result,
      });
    } catch (error) {
      const reason = error instanceof Error ? error.message : "";

      if (reason === "INVALID-CREDENTIALS") {
        res.status(401).json({ message: "Email o contraseña incorrectos" });
        return;
      }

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

      if (reason === "ADMIN-CODE-NOT-CHOSEN") {
        res.status(503).json({
          message: "Todavía no hay un código de seguridad. Elegí uno para entrar.",
        });
        return;
      }

      res.status(500).json({ message: "Error al validar el código" });
    }
  },

  listEmployees: async (_req: Request, res: Response): Promise<void> => {
    try {
      res.status(200).json(await userUseCases.listEmployees());
    } catch {
      res.status(500).json({ message: "Error al buscar los empleados" });
    }
  },

  createEmployee: async (req: Request, res: Response): Promise<void> => {
    const { name, username, password } = (req.body ?? {}) as Record<
      string,
      unknown
    >;

    if (
      typeof name !== "string" ||
      typeof username !== "string" ||
      typeof password !== "string"
    ) {
      res.status(400).json({ message: "Los datos no son válidos" });
      return;
    }

    const newName = name.trim();
    const newUsername = username.trim().toLowerCase();

    if (!newName || newName.length > 60) {
      res.status(400).json({ message: "Escribí el nombre del empleado" });
      return;
    }

    if (!isValidUsername(newUsername)) {
      res.status(400).json({
        message:
          "El usuario tiene que tener de 3 a 30 letras o números, sin espacios, acentos ni arroba",
      });
      return;
    }

    if (!isValidPassword(password)) {
      res.status(400).json({ message: PASSWORD_RULES });
      return;
    }

    try {
      res.status(201).json(
        await userUseCases.createEmployee({
          name: newName,
          username: newUsername,
          password,
        }),
      );
    } catch (error) {
      if (isDuplicateError(error)) {
        res.status(409).json({ message: "Ya hay un empleado con ese usuario" });
        return;
      }

      res.status(500).json({ message: "Error al guardar el empleado" });
    }
  },

  updateEmployee: async (req: Request, res: Response): Promise<void> => {
    const id = String(req.params.id);
    const { password, active } = (req.body ?? {}) as Record<string, unknown>;

    if (
      !isValidObjectId(id) ||
      (password !== undefined && typeof password !== "string") ||
      (active !== undefined && typeof active !== "boolean") ||
      (password === undefined && active === undefined)
    ) {
      res.status(400).json({ message: "Los datos no son válidos" });
      return;
    }

    if (password !== undefined && !isValidPassword(password)) {
      res.status(400).json({ message: PASSWORD_RULES });
      return;
    }

    try {
      res
        .status(200)
        .json(await userUseCases.updateEmployee(id, { password, active }));
    } catch (error) {
      if (error instanceof Error && error.message === "EMPLOYEE-NOT-FOUND") {
        res.status(404).json({ message: "No se encontró el empleado" });
        return;
      }

      res.status(500).json({ message: "Error al guardar el empleado" });
    }
  },

  changeAdminCode: async (req: Request, res: Response): Promise<void> => {
    const { email, password, code } = (req.body ?? {}) as Record<string, unknown>;

    if (
      typeof email !== "string" ||
      typeof password !== "string" ||
      typeof code !== "string"
    ) {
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
        email,
        password,
        newCode,
      );
      res.status(200).json({ message: "Código de seguridad guardado" });
    } catch (error) {
      if (error instanceof Error && error.message === "INVALID-CREDENTIALS") {
        res.status(403).json({ message: "La contraseña no es correcta" });
        return;
      }

      res.status(500).json({ message: "Error al guardar el código" });
    }
  },

  createCredentials: async (req: Request, res: Response): Promise<void> => {
    const { key, email, password } = (req.body ?? {}) as Record<string, unknown>;

    if (
      typeof key !== "string" ||
      typeof email !== "string" ||
      typeof password !== "string"
    ) {
      res.status(400).json({ message: "Los datos no son válidos" });
      return;
    }

    const newEmail = email.trim().toLowerCase();

    if (!isValidEmail(newEmail)) {
      res.status(400).json({ message: "El email no es válido" });
      return;
    }

    if (!isValidPassword(password)) {
      res.status(400).json({ message: PASSWORD_RULES });
      return;
    }

    try {
      await userUseCases.createCredentials(key, newEmail, password);
      res.status(200).json({ message: "Cuenta lista" });
    } catch (error) {
      if (error instanceof Error && error.message === "INVALID-KEY") {
        res.status(403).json({ message: "El enlace no es válido o ya se usó" });
        return;
      }

      if (error instanceof Error && error.message === "NOT-ONE-ACCOUNT") {
        res.status(409).json({
          message: "Tiene que haber una sola cuenta de administrador en la base",
        });
        return;
      }

      if (isDuplicateError(error)) {
        res.status(409).json({ message: "Ya hay otra cuenta con ese email" });
        return;
      }

      res.status(500).json({ message: "Error al guardar la cuenta" });
    }
  },

  changeAccount: async (req: Request, res: Response): Promise<void> => {
    const { password, email, newPassword } = (req.body ?? {}) as Record<
      string,
      unknown
    >;
    const isText = (value: unknown) =>
      value === undefined || typeof value === "string";

    if (typeof password !== "string" || !isText(email) || !isText(newPassword)) {
      res.status(400).json({ message: "Los datos no son válidos" });
      return;
    }

    const changes = {
      email: (email as string | undefined)?.trim().toLowerCase() || undefined,
      newPassword: (newPassword as string | undefined) || undefined,
    };

    if (!changes.email && !changes.newPassword) {
      res.status(400).json({ message: "Escribí un email o una contraseña nueva" });
      return;
    }

    if (changes.email && !isValidEmail(changes.email)) {
      res.status(400).json({ message: "El email no es válido" });
      return;
    }

    if (changes.newPassword && !isValidPassword(changes.newPassword)) {
      res.status(400).json({
        message: PASSWORD_RULES,
      });
      return;
    }

    try {
      const saved = await userUseCases.changeAccount(
        res.locals.user.id,
        password,
        changes,
      );
      res.status(200).json({ message: "Cuenta actualizada", email: saved });
    } catch (error) {
      if (error instanceof Error && error.message === "INVALID-PASSWORD") {
        res.status(403).json({ message: "La contraseña actual no es correcta" });
        return;
      }

      if (isDuplicateError(error)) {
        res.status(409).json({ message: "Ya hay otra cuenta con ese email" });
        return;
      }

      res.status(500).json({ message: "Error al guardar la cuenta" });
    }
  },
};

export { userController };
