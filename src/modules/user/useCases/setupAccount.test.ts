import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { afterEach, mock, test } from "node:test";
import bcrypt from "bcrypt";

import * as setupKey from "../helpers/setupKey.helpers";
import { UserModel } from "../models/user.model";
import { usersServices } from "../services/user.service";
import { userUseCases } from "./user.useCases";

afterEach(() => mock.restoreAll());

test("una clave cualquiera no sirve ni toca la cuenta", async () => {
  const create = mock.method(usersServices, "createCredentials", async () => true);

  for (const key of ["", "cualquiera", createHash("sha256").digest("hex")]) {
    assert.equal(setupKey.isSetupKey(key), false);
    await assert.rejects(
      userUseCases.createCredentials(key, "a@prueba.test", "Prueba123"),
      /INVALID-KEY/,
    );
  }
  assert.equal(create.mock.callCount(), 0);
});

test("cambia los datos de la cuenta que ya existe, una sola vez", async () => {
  const account = { _id: "1", credentialsSetAt: null as Date | null };
  mock.method(UserModel, "find", async () => [account]);
  const update = mock.method(
    UserModel,
    "updateOne",
    async (filter: { credentialsSetAt: null }, change: { $set: object }) => {
      const free = account.credentialsSetAt === filter.credentialsSetAt;
      if (free) Object.assign(account, change.$set);
      return { modifiedCount: free ? 1 : 0 };
    },
  );
  const hash = bcrypt.hashSync("Prueba123", 4);

  assert.equal(await usersServices.createCredentials("a@prueba.test", hash), true);
  assert.equal(await usersServices.createCredentials("b@prueba.test", hash), false);
  assert.deepEqual(update.mock.calls[0]?.arguments[0], {
    _id: "1",
    credentialsSetAt: null,
  });
  assert.equal((account as unknown as { email: string }).email, "a@prueba.test");
});

test("si no hay exactamente una cuenta de administrador, no cambia nada", async () => {
  const update = mock.method(UserModel, "updateOne", async () => ({ modifiedCount: 1 }));

  for (const accounts of [[], [{ _id: "1" }, { _id: "2" }]]) {
    mock.method(UserModel, "find", async () => accounts);
    await assert.rejects(
      usersServices.createCredentials("a@prueba.test", "hash"),
      /NOT-ONE-ACCOUNT/,
    );
  }
  assert.equal(update.mock.callCount(), 0);
});
