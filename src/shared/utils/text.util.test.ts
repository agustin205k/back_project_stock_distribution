import assert from "node:assert/strict";
import { test } from "node:test";
import { escapeRegExp } from "./text.util";

test("un nombre con símbolos se busca tal cual", () => {
  const name = "Agua (12 L) + soda*";
  assert.ok(new RegExp(`^${escapeRegExp(name)}$`, "i").test(name.toLowerCase()));
  assert.doesNotThrow(() => new RegExp(escapeRegExp("Oferta (x2")));
});
