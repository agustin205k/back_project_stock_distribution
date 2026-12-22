import assert from "node:assert/strict";
import { afterEach, beforeEach, mock, test } from "node:test";
import type { AddressInfo } from "node:net";
import bcrypt from "bcrypt";
import express from "express";
import jwt from "jsonwebtoken";

import { roleMiddleware } from "../../../middleware/role.middleware";
import { authMiddleware } from "../../../middleware/auth.middleware";
import type { UserDocument } from "../models/user.model";
import { userRouter } from "../routes/user.router";
import { usersServices } from "../services/user.service";
import { RateLimitHit } from "../../../config/rateLimitStore.config";

const CODE = "codigo-de-prueba";
const PASSWORD = "Prueba123";

const app = express();
app.use(express.json());
app.use("/users", userRouter);
app.get("/admin", authMiddleware, roleMiddleware("admin"), (_req, res) => {
  res.json({ ok: true });
});

const account = {
  _id: "000000000000000000000001",
  name: "Prueba",
  email: "prueba@prueba.test",
  password: bcrypt.hashSync(PASSWORD, 4),
  role: "admin",
  active: true,
} as unknown as UserDocument;

let attempts = 0;
let server: ReturnType<typeof app.listen>;

async function call(path: string, token = "", body?: unknown) {
  const { port } = server.address() as AddressInfo;
  const response = await fetch(`http://127.0.0.1:${port}${path}`, {
    method: body === undefined ? "GET" : "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  });

  return { status: response.status, data: await response.json() };
}

async function login(): Promise<string> {
  const { data } = await call("/users/login", "", {
    email: account.email,
    password: PASSWORD,
  });

  return data.token;
}

beforeEach(async () => {
  attempts = 0;
  process.env.JWT_KEY = "clave-solo-para-tests";
  process.env.ADMIN_CODE = CODE;
  mock.method(usersServices, "findAccountByEmail", async (email: string) =>
    email === account.email ? account : null,
  );
  mock.method(
    usersServices,
    "addAdminCodeAttempt",
    async (_id: string, max: number) => (attempts++ < max ? account : null),
  );
  account.adminCodeHash = undefined;
  mock.method(usersServices, "findAccountById", async () => account);
  mock.method(
    usersServices,
    "saveAdminCode",
    async (_id: string, hash: string) => {
      account.adminCodeHash = hash;
      attempts = 0;
    },
  );
  mock.method(usersServices, "clearAdminCodeAttempts", async () => {
    attempts = 0;
  });
  // El límite de ingresos cuenta en la base: acá no hay ninguna conectada.
  mock.method(RateLimitHit, "findOneAndUpdate", () => ({
    lean: async () => ({ count: 1 }),
  }));
  server = app.listen(0, "127.0.0.1");
  await new Promise((resolve) => server.once("listening", resolve));
});

afterEach(() => {
  mock.restoreAll();
  server.closeAllConnections();
  server.close();
});

test("al iniciar sesión no se entra como administrador", async () => {
  const { status, data } = await call("/users/login", "", {
    email: account.email,
    password: PASSWORD,
  });

  assert.equal(status, 200);
  assert.equal(data.user.role, "employee");
  assert.equal((await call("/admin", data.token)).status, 403);
});

test("el código correcto habilita la administración", async () => {
  const token = await login();
  const { status, data } = await call("/users/admin-access", token, {
    code: CODE,
  });

  assert.equal(status, 200);
  assert.equal(data.user.role, "admin");
  assert.equal((await call("/admin", data.token)).status, 200);
});

test("el celular queda habilitado un año y la administración, 8 horas", async () => {
  const hours = (token: string) => {
    const { iat, exp } = jwt.decode(token) as { iat: number; exp: number };
    return (exp - iat) / 3600;
  };
  const token = await login();
  const { data } = await call("/users/admin-access", token, { code: CODE });

  assert.equal(hours(token), 365 * 24);
  assert.equal(hours(data.token), 8);
});

test("un código incorrecto no da token", async () => {
  const token = await login();
  const { status, data } = await call("/users/admin-access", token, {
    code: "incorrecto",
  });

  assert.equal(status, 403);
  assert.equal(data.token, undefined);
});

test("después de 5 errores no acepta ni el código correcto", async () => {
  const token = await login();

  for (let i = 0; i < 5; i++) {
    await call("/users/admin-access", token, { code: "incorrecto" });
  }

  const { status } = await call("/users/admin-access", token, { code: CODE });
  assert.equal(status, 429);
});

test("pide sesión iniciada y un código de texto", async () => {
  assert.equal(
    (await call("/users/admin-access", "", { code: CODE })).status,
    401,
  );
  assert.equal(
    (await call("/users/admin-access", await login(), { code: { $ne: "" } }))
      .status,
    400,
  );
});

test("sin código configurado nadie entra a la administración", async () => {
  process.env.ADMIN_CODE = "";
  const { status } = await call("/users/admin-access", await login(), {
    code: "cualquiera",
  });

  assert.equal(status, 503);
});

test("el administrador elige el código y el anterior deja de servir", async () => {
  process.env.ADMIN_CODE = "";
  const token = await login();
  const change = (password: string, code: string) =>
    call("/users/admin-code", token, { password, code });
  const enter = async (code: string) =>
    (await call("/users/admin-access", token, { code })).status;

  assert.equal((await change(PASSWORD, "elegido-1")).status, 200);
  assert.equal(await enter("elegido-1"), 200);
  assert.notEqual(account.adminCodeHash, "elegido-1");

  assert.equal((await change(PASSWORD, "elegido-2")).status, 200);
  assert.equal(await enter("elegido-1"), 403);
  assert.equal(await enter("elegido-2"), 200);
});

test("no cambia el código sin la contraseña, sin sesión o si es muy corto", async () => {
  const token = await login();
  const status = async (session: string, password: unknown, code: unknown) =>
    (await call("/users/admin-code", session, { password, code })).status;

  assert.equal(await status(token, "incorrecta", "elegido-1"), 403);
  assert.equal(await status("", PASSWORD, "elegido-1"), 401);
  assert.equal(await status(token, PASSWORD, "12345"), 400);
  assert.equal(await status(token, { $ne: "" }, "elegido-1"), 400);
  assert.equal(account.adminCodeHash, undefined);
});

test("ingresar sin email o contraseña responde 400", async () => {
  assert.equal((await call("/users/login", "", {})).status, 400);
});
