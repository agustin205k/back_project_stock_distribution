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
import { deliveryLinkService } from "../services/deliveryLink.service";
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

// Los tres datos que pide administración.
const adminAccess = (code: unknown, changes: object = {}) =>
  call("/users/admin-access", "", {
    email: account.email,
    password: PASSWORD,
    code,
    ...changes,
  });

const links = new Map<string, Date>();

beforeEach(async () => {
  attempts = 0;
  links.clear();
  mock.method(usersServices, "findAccount", async () => account);
  mock.method(deliveryLinkService, "create", async (hash: string, until: Date) => {
    links.set(hash, until);
  });
  mock.method(deliveryLinkService, "use", async (hash: string) => links.delete(hash));
  process.env.JWT_KEY = "clave-solo-para-tests";
  mock.method(usersServices, "findAccountByEmail", async (email: string) =>
    email === account.email ? account : null,
  );
  mock.method(
    usersServices,
    "addAdminCodeAttempt",
    async (_id: string, max: number) => (attempts++ < max ? account : null),
  );
  account.adminCodeHash = bcrypt.hashSync(CODE, 4);
  account.email = "prueba@prueba.test";
  account.password = bcrypt.hashSync(PASSWORD, 4);
  mock.method(usersServices, "updateAccount", async (_id: string, changes: object) =>
    Object.assign(account, changes),
  );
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
  const { status, data } = await adminAccess(CODE);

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
  const { data } = await adminAccess(CODE);

  assert.equal(hours(token), 365 * 24);
  assert.equal(hours(data.token), 8);
});

test("un código incorrecto no da token", async () => {
  const { status, data } = await adminAccess("incorrecto");

  assert.equal(status, 403);
  assert.equal(data.token, undefined);
});

test("después de 5 errores no acepta ni el código correcto", async () => {
  for (let i = 0; i < 5; i++) {
    await adminAccess("incorrecto");
  }

  const { status } = await adminAccess(CODE);
  assert.equal(status, 429);
});

test("con el código solo no se entra, ni desde un celular habilitado", async () => {
  const token = await login();

  assert.equal(
    (await call("/users/admin-access", token, { code: CODE })).status,
    400,
  );
  assert.equal((await adminAccess(CODE, { password: "Incorrecta1" })).status, 401);
  assert.equal((await adminAccess(CODE, { email: "otro@prueba.test" })).status, 401);
  assert.equal((await adminAccess({ $ne: "" })).status, 400);
});

test("el enlace de reparto habilita un celular sin datos y una sola vez", async () => {
  const { data: admin } = await adminAccess(CODE);
  const { status, data } = await call("/users/delivery-link", admin.token, {});

  assert.equal(status, 201);
  assert.ok(!links.has(data.key));

  const first = await call("/users/delivery-access", "", { key: data.key });

  assert.equal(first.status, 200);
  assert.equal(first.data.user.role, "employee");
  assert.equal((await call("/admin", first.data.token)).status, 403);
  assert.equal(
    (await call("/users/delivery-access", "", { key: data.key })).status,
    403,
  );
});

test("reparto no puede crear enlaces y uno inventado no sirve", async () => {
  assert.equal(
    (await call("/users/delivery-link", await login(), {})).status,
    403,
  );
  assert.equal((await call("/users/delivery-link", "", {})).status, 401);
  assert.equal(
    (await call("/users/delivery-access", "", { key: "inventada" })).status,
    403,
  );
  assert.equal(
    (await call("/users/delivery-access", "", { key: { $ne: "" } })).status,
    400,
  );
});

test("sin código elegido nadie entra, aunque haya uno en el servidor", async () => {
  account.adminCodeHash = undefined;
  process.env.ADMIN_CODE = "cualquiera";
  const { status } = await adminAccess("cualquiera");

  assert.equal(status, 503);
});

test("el administrador elige el código y el anterior deja de servir", async () => {
  account.adminCodeHash = undefined;
  const token = await login();
  const change = (password: string, code: string) =>
    call("/users/admin-code", token, { password, code });
  const enter = async (code: string) =>
    (await adminAccess(code)).status;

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
  assert.ok(bcrypt.compareSync(CODE, account.adminCodeHash!));
});

async function enterAdmin(): Promise<string> {
  const { data } = await adminAccess(CODE);

  return data.token;
}

test("el administrador cambia email y contraseña, y los anteriores dejan de servir", async () => {
  const token = await enterAdmin();
  const { status, data } = await call("/users/account", token, {
    password: PASSWORD,
    email: " Nueva@Prueba.test ",
    newPassword: "Distinta456",
  });

  assert.equal(status, 200);
  assert.equal(data.email, "nueva@prueba.test");
  assert.notEqual(account.password, "Distinta456");

  const enter = async (email: string, password: string) =>
    (await call("/users/login", "", { email, password })).status;
  assert.equal(await enter("nueva@prueba.test", "Distinta456"), 200);
  assert.equal(await enter("nueva@prueba.test", PASSWORD), 401);
  assert.equal(await enter("prueba@prueba.test", "Distinta456"), 401);
});

test("cambiar sólo el email no toca la contraseña", async () => {
  const before = account.password;
  await call("/users/account", await enterAdmin(), {
    password: PASSWORD,
    email: "otra@prueba.test",
  });
  assert.equal(account.email, "otra@prueba.test");
  assert.equal(account.password, before);
});

test("la cuenta no se cambia desde reparto, sin la contraseña o con datos inválidos", async () => {
  const token = await enterAdmin();
  const status = async (session: string, body: object) =>
    (await call("/users/account", session, { password: PASSWORD, ...body })).status;
  const email = "nueva@prueba.test";

  assert.equal(await status("", { email }), 401);
  assert.equal(await status(await login(), { email }), 403);
  assert.equal(await status(token, { email, password: "incorrecta" }), 403);
  assert.equal(await status(token, {}), 400);
  assert.equal(await status(token, { email: "sin-arroba" }), 400);
  assert.equal(await status(token, { email: { $ne: "" } }), 400);
  assert.equal(await status(token, { newPassword: "corta1A" }), 400);
  assert.equal(await status(token, { newPassword: "sinmayuscula1" }), 400);
  assert.equal(account.email, "prueba@prueba.test");

  mock.method(usersServices, "updateAccount", async () => {
    throw Object.assign(new Error("duplicado"), { code: 11000 });
  });
  assert.equal(await status(token, { email }), 409);
});

test("ingresar sin email o contraseña responde 400", async () => {
  assert.equal((await call("/users/login", "", {})).status, 400);
});
