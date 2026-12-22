import assert from "node:assert/strict";
import { afterEach, beforeEach, mock, test } from "node:test";
import { Types } from "mongoose";
import { clientsServices } from "../../client/services/client.service";
import { ProductModel } from "../../product/models/product.model";
import { transferAliasService } from "../../transferAlias/services/transferAlias.service";
import { containerOf, parseReturned } from "../helpers/containers.helpers";
import type { Sale } from "../models/sale.model";
import { saleService } from "../services/sale.service";
import { saleUseCases, type CreateSaleData } from "./sale.useCases";

const stub = (target: object, name: string, work: (...args: never[]) => unknown) =>
  mock.method(target as Record<string, () => unknown>, name, work as () => unknown);

const id = () => new Types.ObjectId().toString();
const soda = { _id: new Types.ObjectId(), name: "Soda sifón 1,5 L", price: 1200, active: true };
let exchanged: unknown[];

const sale = (changes: Partial<CreateSaleData> = {}): CreateSaleData => ({
  clientId: id(),
  employeeId: id(),
  date: "2026-12-22",
  day: "Martes",
  type: "Habitual",
  deliverySignature: "firma",
  status: "compro",
  products: [{ productId: soda._id.toString(), quantity: 6 }],
  paymentMethod: "transferencia",
  transferAlias: " Azahares.MP ",
  returnedContainers: { sodaContainers: 4 },
  ...changes,
});

beforeEach(() => {
  exchanged = [];
  stub(clientsServices, "getById", async () => ({ specialPrices: new Map() }));
  stub(clientsServices, "exchangeContainers", async (_id: never, difference: never) => {
    exchanged.push(difference);
  });
  stub(ProductModel, "findById", async () => soda);
  stub(saleService, "findBySolicitudId", async () => null);
  stub(saleService, "findByReparto", async () => []);
  stub(saleService, "nextReceiptNumber", async () => 15);
  stub(saleService, "inTransaction", async (work: never) => (work as () => unknown)());
  stub(saleService, "create", async (data: never) => data);
  stub(transferAliasService, "findByAlias", async (alias: never) =>
    alias === "azahares.mp" ? { alias } : null,
  );
});

afterEach(() => mock.restoreAll());

test("la compra guarda boleta, alias y envases, y actualiza la ficha del cliente", async () => {
  const saved = await saleUseCases.create(sale());

  assert.equal(saved.receiptNumber, 15);
  assert.equal(saved.transferAlias, "azahares.mp");
  assert.equal(saved.total, 7200);
  assert.deepEqual(exchanged, [{ sodaContainers: 2, containers12L: 0, containers20L: 0 }]);
});

test("sin informar devueltos no toca la ficha", async () => {
  await saleUseCases.create(sale({ returnedContainers: undefined }));
  assert.deepEqual(exchanged, []);
});

test("el alias se ignora si no fue transferencia y se rechaza si no está agendado", async () => {
  const cash = await saleUseCases.create(sale({ paymentMethod: "efectivo" }));
  assert.equal(cash.transferAlias, undefined);
  await assert.rejects(saleUseCases.create(sale({ transferAlias: "otro.alias" })), /ALIAS-INVALIDO/);
});

test("una visita sin compra no lleva boleta ni mueve envases", async () => {
  const visit = await saleUseCases.create(sale({ status: "repasar", products: [] }));
  assert.equal(visit.receiptNumber, undefined);
  assert.equal(visit.returnedContainers, undefined);
  assert.deepEqual(exchanged, []);
});

test("un reenvío igual devuelve la venta; con otros envases o alias es conflicto", async () => {
  const data = sale({ requestId: "r1" });
  const first = await saleUseCases.create(data);
  stub(saleService, "findBySolicitudId", async () => first as unknown as Sale);

  assert.equal(await saleUseCases.create(data), first);
  await assert.rejects(
    saleUseCases.create({ ...data, returnedContainers: { sodaContainers: 5 } }),
    /SOLICITUD-ID-CONFLICTO/,
  );
  await assert.rejects(
    saleUseCases.create({ ...data, transferAlias: "otro.alias" }),
    /SOLICITUD-ID-CONFLICTO/,
  );
});

test("cada producto usa su envase", () => {
  const of = (name: string, asset?: string) => containerOf({ name, asset } as never);
  assert.equal(of("Bidón 12 L"), "containers12L");
  assert.equal(of("Bidón de agua de 20 litros"), "containers20L");
  assert.equal(of("Agua 2 L"), null);
  assert.equal(of("Dispenser natural"), null);
  assert.equal(of("Sifón"), "sodaContainers");
  assert.equal(of("Promo", "bidon20"), "containers20L");
});

test("rechaza cantidades de envases inválidas", () => {
  for (const bad of [{ sodaContainers: -1 }, { containers12L: 1.5 }, { containers20L: "2" }, "3"]) {
    assert.throws(() => parseReturned(bad), /ENVASES-DEVUELTOS-INVALIDOS/);
  }
  assert.equal(parseReturned(undefined), undefined);
});

test("reenviar la compra de una visita ya actualizada la devuelve; con otros datos se rechaza", async () => {
  const data = sale();
  const closed = await saleUseCases.create(data);
  exchanged = [];
  stub(saleService, "getById", async () => closed);
  const update = mock.method(saleService, "updatePending", async () => null);

  assert.equal(await saleUseCases.update(id(), data), closed);
  await assert.rejects(
    saleUseCases.update(id(), { ...data, paymentMethod: "efectivo" }),
    /VENTA-COMPRO-NO-EDITABLE/,
  );
  assert.equal(update.mock.callCount(), 0);
  assert.deepEqual(exchanged, []);
});
