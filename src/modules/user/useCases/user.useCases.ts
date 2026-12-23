import { createHash, randomBytes } from "node:crypto";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";

import type { Role, UserDocument } from "../models/user.model";
import { isSetupKey } from "../helpers/setupKey.helpers";
import { deliveryLinkService } from "../services/deliveryLink.service";
import { usersServices } from "../services/user.service";

export const MAX_CODE_ATTEMPTS = 5;
export const CODE_WINDOW_MS = 15 * 60 * 1000;

export const DELIVERY_LINK_MS = 24 * 60 * 60 * 1000;

const SESSION_DURATION = { employee: "365d", admin: "8h" } as const;

const hashKey = (key: string) =>
  createHash("sha256").update(key).digest("hex");

type Session = {
  token: string;
  user: { id: string; name: string; email: string; role: Role };
};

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

async function checkCredentials(
  email: string,
  password: string,
): Promise<UserDocument> {
  const user = await usersServices.findAccountByEmail(email);

  if (
    !user ||
    user.active === false ||
    !(await bcrypt.compare(password, user.password))
  ) {
    throw new Error("INVALID-CREDENTIALS");
  }

  return user;
}

const userUseCases = {
  login: async (email: string, password: string): Promise<Session> =>
    createSession(await checkCredentials(email, password), "employee"),

  enterAdmin: async (
    email: string,
    password: string,
    code: string,
  ): Promise<Session> => {
    const userId = (await checkCredentials(email, password))._id.toString();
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

  createDeliveryLink: async (): Promise<{ key: string; expiresAt: Date }> => {
    const key = randomBytes(24).toString("base64url");
    const expiresAt = new Date(Date.now() + DELIVERY_LINK_MS);

    await deliveryLinkService.create(hashKey(key), expiresAt);

    return { key, expiresAt };
  },

  enterDelivery: async (key: string): Promise<Session> => {
    const user = await usersServices.findAccount();

    if (!user) {
      throw new Error("ACCOUNT-NOT-FOUND");
    }

    if (!(await deliveryLinkService.use(hashKey(key)))) {
      throw new Error("INVALID-KEY");
    }

    return createSession(user, "employee");
  },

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
