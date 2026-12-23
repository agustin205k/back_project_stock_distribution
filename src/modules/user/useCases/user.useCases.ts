import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";

import type { Role, UserDocument } from "../models/user.model";
import { isSetupKey } from "../helpers/setupKey.helpers";
import { usersServices } from "../services/user.service";

export const MAX_CODE_ATTEMPTS = 5;
export const CODE_WINDOW_MS = 15 * 60 * 1000;

// El administrador habilita el celular una sola vez y el repartidor no vuelve a
// ingresar. Para cerrar todos los celulares a la vez se cambia JWT_KEY.
const SESSION_DURATION = { employee: "365d", admin: "8h" } as const;

type Session = {
  token: string;
  user: { id: string; name: string; email: string; role: Role };
};

// El rol de la sesión no sale de la base: es "employee" al iniciar sesión y
// "admin" sólo después de ingresar el código.
function createSession(user: UserDocument, role: Role): Session {
  const jwtKey = process.env.JWT_KEY;

  if (!jwtKey) {
    throw new Error("Falta configurar JWT_KEY en el archivo .env");
  }

  const id = user._id.toString();

  return {
    token: jwt.sign({ id, role }, jwtKey, {
      expiresIn: SESSION_DURATION[role],
    }),
    user: { id, name: user.name, email: user.email, role },
  };
}

const userUseCases = {
  login: async (email: string, password: string): Promise<Session> => {
    const user = await usersServices.findAccountByEmail(email);

    if (!user || user.active === false) {
      throw new Error("INVALID-CREDENTIALS");
    }

    const validPassword = await bcrypt.compare(password, user.password);

    if (!validPassword) {
      throw new Error("INVALID-CREDENTIALS");
    }

    return createSession(user, "employee");
  },

  /** Cambia la sesión a administrador si el código es correcto. */
  enterAdmin: async (userId: string, code: string): Promise<Session> => {
    const user = await usersServices.addAdminCodeAttempt(
      userId,
      MAX_CODE_ATTEMPTS,
      CODE_WINDOW_MS,
    );

    if (!user) {
      throw new Error("TOO-MANY-ATTEMPTS");
    }

    if (!user.adminCodeHash) {
      throw new Error("ADMIN-CODE-NOT-CHOSEN");
    }

    if (!(await bcrypt.compare(code.trim(), user.adminCodeHash))) {
      throw new Error("INVALID-CODE");
    }

    await usersServices.clearAdminCodeAttempts(userId);

    return createSession(user, "admin");
  },

  /**
   * El administrador elige el código. Se confirma con la contraseña de la
   * cuenta, que el repartidor no tiene: sirve también si se olvidó el código.
   */
  changeAdminCode: async (
    userId: string,
    password: string,
    code: string,
  ): Promise<void> => {
    const user = await usersServices.findAccountById(userId);

    if (!user || !(await bcrypt.compare(password, user.password))) {
      throw new Error("INVALID-PASSWORD");
    }

    await usersServices.saveAdminCode(userId, await bcrypt.hash(code, 10));
  },

  /** Primera vez: el administrador elige sus datos con el enlace de un solo uso. */
  createCredentials: async (
    key: string,
    email: string,
    password: string,
  ): Promise<void> => {
    if (!isSetupKey(key)) {
      throw new Error("INVALID-KEY");
    }

    const created = await usersServices.createCredentials(
      email,
      await bcrypt.hash(password, 10),
    );

    if (!created) {
      throw new Error("INVALID-KEY");
    }
  },

  /** Cambia el email o la contraseña de la cuenta. Devuelve el email que queda. */
  changeAccount: async (
    userId: string,
    password: string,
    changes: { email?: string; newPassword?: string },
  ): Promise<string> => {
    const user = await usersServices.findAccountById(userId);

    if (!user || !(await bcrypt.compare(password, user.password))) {
      throw new Error("INVALID-PASSWORD");
    }

    const updated = await usersServices.updateAccount(userId, {
      ...(changes.email ? { email: changes.email } : {}),
      ...(changes.newPassword
        ? { password: await bcrypt.hash(changes.newPassword, 10) }
        : {}),
    });

    if (!updated) {
      throw new Error("ACCOUNT-NOT-FOUND");
    }

    return updated.email;
  },
};

export { userUseCases };
