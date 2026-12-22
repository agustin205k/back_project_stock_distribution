import { Types, type ClientSession } from "mongoose";
import {
  SKUS,
  ENABLED_TYPES,
  ADMIN_ONLY_TYPES,
  type SkuStock,
  type StockMovementType,
} from "../models/stockMovement.model";
import { stockMovementServices } from "../services/stockMovement.service";
import { stockBalanceServices } from "../services/stockBalance.service";
import { clientsServices, type ContainerField } from "../../client/services/client.service";
import {
  withTransaction,
  isDuplicateError,
} from "../../../shared/utils/withTransaction";
import type { StockMovementDocument } from "../models/stockMovement.model";
import type { StockBalancesDocument } from "../models/stockBalance.model";
import type { Role } from "../../user/models/user.model";

type CurrentUser = { id: string; role: Role };

type MovementData = {
  type: StockMovementType;
  sku: SkuStock;
  quantity: number;
  origin?: string;
  destination?: string;
  reason?: string;
  requestId?: string;
  compensates?: string;
  clientId?: string;
};

type RegisterResult = {
  movement: StockMovementDocument;
  movements?: StockMovementDocument[];
  warehouse: Record<string, number>;
  alreadyApplied: boolean;
};

const EMPTY_SKU_OF_LL: Partial<Record<SkuStock, SkuStock>> = {
  "LL-12": "VA-12",
  "LL-20": "VA-20",
  "LL-SODA": "VA-SODA",
};

const CONTAINER_FIELD_OF_VA: Partial<Record<SkuStock, ContainerField>> = {
  "VA-12": "containers12L",
  "VA-20": "containers20L",
  "VA-SODA": "sodaContainers",
};

const DISPENSER_FIELD_OF_DSP: Partial<Record<SkuStock, ContainerField>> = {
  "DSP-NAT": "naturalDispenser",
  "DSP-FRI": "hotColdDispenser",
};

function isAdminOnly(type: StockMovementType): boolean {
  return ADMIN_ONLY_TYPES.includes(type);
}

function calcularDelta(
  type: StockMovementType,
  quantity: number,
): number {
  if (
    type === "ingreso-lleno" ||
    type === "compra-envase" ||
    type === "recepcion-vacio" ||
    type === "devolucion-dispenser"
  ) {
    return Math.abs(quantity);
  }

  if (type === "baja") {
    return -Math.abs(quantity);
  }

  return quantity;
}

function validateData(
  data: MovementData,
  user: CurrentUser,
): { origin: string; destination: string } {
  if (!ENABLED_TYPES.includes(data.type)) {
    throw new Error("TIPO-NO-HABILITADO");
  }

  if (isAdminOnly(data.type) && user.role === "employee") {
    throw new Error("SIN-PERMISOS");
  }

  if (!Number.isInteger(data.quantity) || data.quantity === 0) {
    throw new Error("CANTIDAD-INVALIDA");
  }

  if (
    (data.type === "ingreso-lleno" ||
      data.type === "compra-envase" ||
      data.type === "llenado" ||
      data.type === "recepcion-vacio" ||
      data.type === "devolucion-dispenser") &&
    data.quantity < 0
  ) {
    throw new Error("CANTIDAD-INVALIDA");
  }

  if (
    (data.type === "baja" || data.type === "ajuste" || data.type === "compensatorio") &&
    !data.reason
  ) {
    throw new Error("MOTIVO-REQUERIDO");
  }

  if (data.type === "compensatorio" && !data.compensates) {
    throw new Error("COMPENSA-REQUERIDO");
  }

  if (data.type === "ingreso-lleno" && !data.sku.startsWith("LL-")) {
    throw new Error("SKU-NO-CORRESPONDE");
  }

  if (
    data.type === "compra-envase" &&
    !data.sku.startsWith("VA-") &&
    !data.sku.startsWith("DSP-")
  ) {
    throw new Error("SKU-NO-CORRESPONDE");
  }

  if (data.type === "llenado" && !data.sku.startsWith("LL-")) {
    throw new Error("SKU-NO-CORRESPONDE");
  }

  if (data.type === "recepcion-vacio" || data.type === "devolucion-dispenser") {
    const expectedPrefix =
      data.type === "recepcion-vacio" ? "VA-" : "DSP-";

    if (!data.sku.startsWith(expectedPrefix)) {
      throw new Error("SKU-NO-CORRESPONDE");
    }

    if (!data.clientId) {
      throw new Error("CLIENTE-REQUERIDO");
    }

    if (!Types.ObjectId.isValid(data.clientId)) {
      throw new Error("CLIENTE-REQUERIDO");
    }
  }

  const origin =
    data.origin ??
    (data.type === "ingreso-lleno" || data.type === "compra-envase"
      ? "proveedor"
      : data.type === "recepcion-vacio" ||
          data.type === "devolucion-dispenser"
        ? `cliente:${data.clientId}`
        : "deposito");

  const destination =
    data.destination ??
    (data.type === "baja" ? "baja" : "deposito");

  return { origin, destination };
}

async function resolveCompensating(
  data: MovementData,
  session: ClientSession,
): Promise<{ quantity: number; origin: string; destination: string }> {
  const original = await stockMovementServices.findById(
    data.compensates as string,
  );

  if (!original) {
    throw new Error("COMPENSA-NOT-FOUND");
  }

  if (original.sku !== data.sku) {
    throw new Error("COMPENSA-SKU-DISTINTO");
  }

  if (original.type === "compensatorio") {
    throw new Error("COMPENSA-INVALIDA");
  }

  // Dos envíos a la vez chocan al actualizar los saldos: la transacción del
  // segundo se repite y acá ya encuentra la compensación del primero.
  if (await stockMovementServices.isCompensated(original.id, session)) {
    throw new Error("COMPENSA-REPETIDA");
  }

  return {
    quantity: -original.quantity,
    origin: "deposito",
    destination: "ajuste",
  };
}

async function fillFlow(
  data: MovementData,
  user: CurrentUser,
  session: ClientSession,
): Promise<RegisterResult> {
  const originSku = EMPTY_SKU_OF_LL[data.sku];

  if (!originSku) {
    throw new Error("SKU-NO-CORRESPONDE");
  }

  const quantity = Math.abs(data.quantity);

  await stockBalanceServices.getOrCreate(session);

  const movOrigin = await stockMovementServices.create(
    {
      date: new Date(),
      type: "llenado",
      sku: originSku,
      quantity: -quantity,
      origin: "deposito",
      destination: "transformacion",
      reason: data.reason,
      userId: new Types.ObjectId(user.id),
      requestId: data.requestId,
    },
    session,
  );

  const movDestination = await stockMovementServices.create(
    {
      date: new Date(),
      type: "llenado",
      sku: data.sku,
      quantity,
      origin: "transformacion",
      destination: "deposito",
      reason: data.reason,
      userId: new Types.ObjectId(user.id),
      requestId: data.requestId,
    },
    session,
  );

  const originBalances = await stockBalanceServices.applyDelta(
    originSku,
    -quantity,
    session,
  );

  if (!originBalances) {
    throw new Error("STOCK-INSUFICIENTE");
  }

  const destinationBalances = await stockBalanceServices.applyDelta(
    data.sku,
    quantity,
    session,
  );

  if (!destinationBalances) {
    throw new Error("STOCK-INSUFICIENTE");
  }

  return {
    movement: movDestination,
    movements: [movOrigin, movDestination],
    warehouse: destinationBalances.warehouse,
    alreadyApplied: false,
  };
}

async function clientReceptionFlow(
  data: MovementData,
  user: CurrentUser,
  session: ClientSession,
): Promise<RegisterResult> {
  const clientId = data.clientId as string;

  // El mapa se elige por tipo: recepcion-vacio sólo toca contadores de
  // envases (VA-*), devolucion-dispenser sólo contadores de dispensers
  // (DSP-*). Nunca se pisan entre sí.
  const campo =
    data.type === "devolucion-dispenser"
      ? DISPENSER_FIELD_OF_DSP[data.sku]
      : CONTAINER_FIELD_OF_VA[data.sku];

  if (!campo) {
    throw new Error("SKU-NO-CORRESPONDE");
  }

  const quantity = Math.abs(data.quantity);

  const subtraction = await clientsServices.subtractContainers(
    clientId,
    campo,
    quantity,
    session,
  );

  if (subtraction.status === "NOT-FOUND") {
    throw new Error("CLIENTE-NOT-FOUND");
  }

  if (subtraction.status === "SIN-ENVASES") {
    throw new Error("CLIENTE-SIN-ENVASES");
  }

  await stockBalanceServices.getOrCreate(session);

  const movement = await stockMovementServices.create(
    {
      date: new Date(),
      type: data.type,
      sku: data.sku,
      quantity,
      origin: `cliente:${clientId}`,
      destination: "deposito",
      reason: data.reason,
      userId: new Types.ObjectId(user.id),
      requestId: data.requestId,
    },
    session,
  );

  const balances = await stockBalanceServices.applyDelta(
    data.sku,
    quantity,
    session,
  );

  if (!balances) {
    throw new Error("STOCK-INSUFICIENTE");
  }

  return {
    movement,
    warehouse: balances.warehouse,
    alreadyApplied: false,
  };
}

const inventoryUseCases = {
  registerMovement: async (
    data: MovementData,
    user: CurrentUser,
  ): Promise<RegisterResult> => {
    const { origin, destination } = validateData(data, user);

    if (data.requestId) {
      const existing = await stockMovementServices.findByRequestAndSku(
        data.requestId,
        data.sku,
      );

      if (existing) {
        const balances = await stockBalanceServices.getOrCreate();

        return {
          movement: existing,
          warehouse: balances.warehouse,
          alreadyApplied: true,
        };
      }
    }

    // Fuera de la transacción: en una base nueva todavía no existen los saldos.
    await stockBalanceServices.getOrCreate();

    try {
      if (data.type === "llenado") {
        return await withTransaction((session) =>
          fillFlow(data, user, session),
        );
      }

      if (
        data.type === "recepcion-vacio" ||
        data.type === "devolucion-dispenser"
      ) {
        return await withTransaction((session) =>
          clientReceptionFlow(data, user, session),
        );
      }

      return await withTransaction(async (session) => {
        let signedQuantity = calcularDelta(data.type, data.quantity);
        let finalOrigin = origin;
        let finalDestination = destination;

        if (data.type === "compensatorio") {
          const compensation = await resolveCompensating(data, session);
          signedQuantity = compensation.quantity;
          finalOrigin = compensation.origin;
          finalDestination = compensation.destination;
        }

        const movement = await stockMovementServices.create(
          {
            date: new Date(),
            type: data.type,
            sku: data.sku,
            quantity: signedQuantity,
            origin: finalOrigin,
            destination: finalDestination,
            reason: data.reason,
            userId: new Types.ObjectId(user.id),
            requestId: data.requestId,
            compensates: data.compensates
              ? new Types.ObjectId(data.compensates)
              : undefined,
          },
          session,
        );

        const balances = await stockBalanceServices.applyDelta(
          data.sku,
          signedQuantity,
          session,
        );

        if (!balances) {
          throw new Error("STOCK-INSUFICIENTE");
        }

        return {
          movement,
          warehouse: balances.warehouse,
          alreadyApplied: false,
        };
      });
    } catch (error) {
      if (isDuplicateError(error) && data.requestId) {
        const existing = await stockMovementServices.findByRequestAndSku(
          data.requestId,
          data.sku,
        );

        if (existing) {
          const balances = await stockBalanceServices.getOrCreate();

          return {
            movement: existing,
            warehouse: balances.warehouse,
            alreadyApplied: true,
          };
        }
      }

      throw error;
    }
  },

  getStock: async (): Promise<{
    warehouse: Record<string, number>;
    thresholds: Record<string, number>;
    alerts: { sku: string; balance: number; threshold: number }[];
    writeOffs: Record<string, number>;
  }> => {
    const balances = await stockBalanceServices.getOrCreate();
    const writeOffs = await stockMovementServices.writeOffTotals();

    const alerts: { sku: string; balance: number; threshold: number }[] = [];

    for (const sku of SKUS) {
      const threshold = balances.thresholds[sku];
      const balance = balances.warehouse[sku] ?? 0;

      if (typeof threshold === "number" && balance < threshold) {
        alerts.push({ sku, balance, threshold });
      }
    }

    return {
      warehouse: balances.warehouse,
      thresholds: balances.thresholds,
      alerts,
      writeOffs,
    };
  },

  listMovements: async (filter: {
    sku?: SkuStock;
    type?: StockMovementType;
    dateFrom?: string;
    dateTo?: string;
    limit?: number;
  }): Promise<{ movements: StockMovementDocument[]; quantity: number }> => {
    const movements = await stockMovementServices.list(filter);

    return { movements, quantity: movements.length };
  },
};

export { inventoryUseCases };
export type { MovementData, RegisterResult, CurrentUser };
