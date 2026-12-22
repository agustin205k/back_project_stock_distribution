import { Types } from "mongoose";
import {
  DELIVERY_DAYS,
  type DeliveryClosing,
  type DeliveryDay,
  type DeliveryStage,
  type ClosingItem,
  type DeliveryItem,
  type DeliveryDocument,
  type PaymentMethodTotals,
} from "../models/delivery.model";
import { deliveryServices } from "../services/delivery.service";
import { isDuplicateError } from "../../../shared/utils/withTransaction";
import type { Role } from "../../user/models/user.model";

type CurrentUser = { id: string; role: Role; email?: string };

// Etapas que se pueden guardar en un reparto activo. "finalizado" sólo se
// alcanza con finalizar().
const ACTIVE_STAGES: DeliveryStage[] = [
  "salida",
  "visitas",
  "llegada",
  "reporte",
];

// Cierres históricos por consulta (GET /deliveries).
const DEFAULT_CLOSINGS_LIMIT = 100;
const MAX_CLOSINGS_LIMIT = 1000;

type CreateDeliveryData = {
  uniqueKey: string;
  stage: DeliveryStage;
  date: string;
  day: DeliveryDay;
  items: DeliveryItem[];
  employee?: string;
};

type SaveDeliveryData = {
  revision: number;
  stage: DeliveryStage;
  date: string;
  day: DeliveryDay;
  items: DeliveryItem[];
};

type FinishDeliveryData = {
  items: ClosingItem[];
  saleTotal: number;
  paymentMethodTotals: PaymentMethodTotals;
  hasDifferences: boolean;
  differenceReason?: string;
  differenceDetail?: string;
};

type DeliveryResult = {
  delivery: DeliveryDocument;
  alreadyApplied: boolean;
};

// Registro de cierre con la MISMA forma que el frontend guardaba en
// localStorage (`agua-y-soda-deliveries`), para que Inventario e
// HistorialCliente lo consuman sin cambiar su lectura.
type ClosingRecord = {
  id: string;
  date: string;
  day: DeliveryDay;
  employee: string;
  items: ClosingItem[];
  saleTotal: number;
  paymentMethodTotals: PaymentMethodTotals;
  hasDifferences: boolean;
  differenceReason: string;
  differenceDetail: string;
};

// Errores con el reparto asociado: la respuesta HTTP lo devuelve para que
// el cliente adopte lo que realmente quedó guardado.
class DeliveryWithDocumentError extends Error {
  readonly delivery: DeliveryDocument | null;

  constructor(code: string, delivery: DeliveryDocument | null) {
    super(code);
    this.name = "ErrorRepartoConDocumento";
    this.delivery = delivery;
  }
}

function isValidDate(date: unknown): date is string {
  if (typeof date !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    return false;
  }

  const verified = new Date(`${date}T00:00:00.000Z`);

  return (
    !Number.isNaN(verified.getTime()) &&
    verified.toISOString().slice(0, 10) === date
  );
}

function isWholeNumber(value: unknown): value is number {
  return typeof value === "number" && Number.isInteger(value) && value >= 0;
}

function isNumber(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value);
}

function validateDateAndDay(date: unknown, day: unknown): void {
  if (!isValidDate(date)) {
    throw new Error("FECHA-INVALIDA");
  }

  if (!DELIVERY_DAYS.includes(day as DeliveryDay)) {
    throw new Error("DIA-INVALIDO");
  }
}

function validateItems(items: unknown): asserts items is DeliveryItem[] {
  if (!Array.isArray(items) || items.length === 0) {
    throw new Error("ITEMS-INVALIDOS");
  }

  const seen = new Set<string>();

  for (const item of items as Array<Partial<DeliveryItem>>) {
    if (
      typeof item?.productId !== "string" ||
      item.productId.trim().length === 0 ||
      typeof item.name !== "string" ||
      !isNumber(item.price) ||
      item.price < 0 ||
      !isWholeNumber(item.outgoing) ||
      !isWholeNumber(item.returnedFull) ||
      !isWholeNumber(item.returnedEmpty)
    ) {
      throw new Error("ITEMS-INVALIDOS");
    }

    // Un mismo producto no puede repetirse: la firma del reparto
    // (`productId:salida`) lo supone único.
    if (seen.has(item.productId)) {
      throw new Error("ITEMS-INVALIDOS");
    }

    seen.add(item.productId);
  }
}

// Regla que ya aplica la pantalla: los llenos que vuelven no pueden
// superar los que salieron.
function validateReturnedFull(items: DeliveryItem[]): void {
  if (items.some((item) => item.returnedFull > item.outgoing)) {
    throw new Error("VUELTA-SUPERA-SALIDA");
  }
}

function validateActiveStage(stage: unknown): void {
  if (!ACTIVE_STAGES.includes(stage as DeliveryStage)) {
    throw new Error("ETAPA-INVALIDA");
  }
}

function itemFieldsOnly(item: DeliveryItem): DeliveryItem {
  return {
    productId: item.productId.trim(),
    name: item.name.trim(),
    price: item.price,
    outgoing: item.outgoing,
    returnedFull: item.returnedFull,
    returnedEmpty: item.returnedEmpty,
  };
}

function validateClosing(data: FinishDeliveryData): void {
  validateItems(data.items);
  validateReturnedFull(data.items);

  const totals = data.paymentMethodTotals as Partial<PaymentMethodTotals> | undefined;

  if (
    !isNumber(data.saleTotal) ||
    !totals ||
    !isNumber(totals.efectivo) ||
    !isNumber(totals.transferencia) ||
    !isNumber(totals.fiado) ||
    !isNumber(totals.noMethod) ||
    !isNumber(totals.collectedToday) ||
    !isNumber(totals.toCollect) ||
    !isNumber(totals.grandTotal)
  ) {
    throw new Error("TOTALES-INVALIDOS");
  }

  if (typeof data.hasDifferences !== "boolean") {
    throw new Error("DIFERENCIAS-INVALIDAS");
  }

  // Regla que ya aplica la pantalla: con diferencias, motivo y detalle
  // son obligatorios.
  if (
    data.hasDifferences &&
    (typeof data.differenceReason !== "string" ||
      data.differenceReason.trim().length === 0 ||
      typeof data.differenceDetail !== "string" ||
      data.differenceDetail.trim().length === 0)
  ) {
    throw new Error("MOTIVO-DIFERENCIA-REQUERIDO");
  }
}

function optional(value: unknown): number | null {
  return typeof value === "number" && Number.isFinite(value) ? value : null;
}

// Representación estable del contenido de un cierre para comparar un
// reintento con lo ya guardado (ignora fechas de creación).
function closingSignature(closing: {
  items: ClosingItem[];
  saleTotal: number;
  paymentMethodTotals: PaymentMethodTotals;
  hasDifferences: boolean;
  differenceReason?: string;
  differenceDetail?: string;
}): string {
  const totals = closing.paymentMethodTotals;

  return JSON.stringify({
    items: closing.items.map((item) => [
      String(item.productId).trim(),
      item.outgoing,
      item.returnedFull,
      item.returnedEmpty,
      item.price,
      optional(item.sold),
      optional(item.registeredSold),
      optional(item.soldByReturn),
      optional(item.difference),
      optional(item.amount),
    ]),
    saleTotal: closing.saleTotal,
    totals: [
      totals.efectivo,
      totals.transferencia,
      totals.fiado,
      totals.noMethod,
      totals.collectedToday,
      totals.toCollect,
      totals.grandTotal,
    ],
    hasDifferences: closing.hasDifferences,
    reason: (closing.differenceReason ?? "").trim(),
    detail: (closing.differenceDetail ?? "").trim(),
  });
}

function toClosingRecord(delivery: DeliveryDocument): ClosingRecord {
  const closing = delivery.closing;

  if (!closing) {
    throw new Error("REPARTO-SIN-CIERRE");
  }

  return {
    id: delivery.uniqueKey,
    date: delivery.date,
    day: delivery.day,
    employee: delivery.employee,
    items: closing.items.map((item) => ({
      productId: item.productId,
      name: item.name,
      price: item.price,
      outgoing: item.outgoing,
      returnedFull: item.returnedFull,
      returnedEmpty: item.returnedEmpty,
      sold: item.sold,
      registeredSold: item.registeredSold,
      soldByReturn: item.soldByReturn,
      difference: item.difference,
      amount: item.amount,
    })),
    saleTotal: closing.saleTotal,
    paymentMethodTotals: {
      efectivo: closing.paymentMethodTotals.efectivo,
      transferencia: closing.paymentMethodTotals.transferencia,
      fiado: closing.paymentMethodTotals.fiado,
      noMethod: closing.paymentMethodTotals.noMethod,
      collectedToday: closing.paymentMethodTotals.collectedToday,
      toCollect: closing.paymentMethodTotals.toCollect,
      grandTotal: closing.paymentMethodTotals.grandTotal,
      debtCollected: closing.paymentMethodTotals.debtCollected ?? 0,
    },
    hasDifferences: closing.hasDifferences,
    differenceReason: closing.differenceReason,
    differenceDetail: closing.differenceDetail,
  };
}

const deliveryUseCases = {
  // Crea el reparto activo. Idempotente por `claveUnica`:
  // - misma clave y misma fecha/día → devuelve el existente (yaAplicado);
  // - misma clave con otra fecha/día → conflicto;
  // - clave nueva pero ya hay un reparto activo → REPARTO-ACTIVO-EXISTENTE
  //   (con el activo, para que el dispositivo lo adopte).
  create: async (
    data: CreateDeliveryData,
    user: CurrentUser,
  ): Promise<DeliveryResult> => {
    if (
      typeof data.uniqueKey !== "string" ||
      data.uniqueKey.trim().length === 0
    ) {
      throw new Error("CLAVE-UNICA-REQUERIDA");
    }

    validateDateAndDay(data.date, data.day);
    validateActiveStage(data.stage);
    validateItems(data.items);
    validateReturnedFull(data.items);

    const uniqueKey = data.uniqueKey.trim();

    const resolveExisting = (existing: DeliveryDocument): DeliveryResult => {
      if (existing.date !== data.date || existing.day !== data.day) {
        throw new DeliveryWithDocumentError("CLAVE-UNICA-CONFLICTO", existing);
      }

      return { delivery: existing, alreadyApplied: true };
    };

    const prior = await deliveryServices.findByUniqueKey(uniqueKey);

    if (prior) {
      return resolveExisting(prior);
    }

    const active = await deliveryServices.findActive();

    if (active) {
      throw new DeliveryWithDocumentError("REPARTO-ACTIVO-EXISTENTE", active);
    }

    try {
      const delivery = await deliveryServices.create({
        uniqueKey,
        stage: data.stage,
        date: data.date,
        day: data.day,
        items: data.items.map(itemFieldsOnly),
        userId: new Types.ObjectId(user.id),
        employee: (data.employee ?? user.email ?? "Sin identificar").trim(),
      });

      return { delivery, alreadyApplied: false };
    } catch (error) {
      // Dos envíos simultáneos cruzaron las guardas: el índice único
      // (claveUnica o único activo) frenó el segundo. Se reconsulta.
      if (isDuplicateError(error)) {
        const mismaClave =
          await deliveryServices.findByUniqueKey(uniqueKey);

        if (mismaClave) {
          return resolveExisting(mismaClave);
        }

        const otherActive = await deliveryServices.findActive();

        if (otherActive) {
          throw new DeliveryWithDocumentError(
            "REPARTO-ACTIVO-EXISTENTE",
            otherActive,
          );
        }
      }

      throw error;
    }
  },

  // Reparto activo (o null si no hay).
  getActive: async (): Promise<DeliveryDocument | null> => {
    return await deliveryServices.findActive();
  },

  // Guarda el estado del reparto activo con control de revisión.
  save: async (
    id: string,
    data: SaveDeliveryData,
  ): Promise<DeliveryDocument> => {
    if (!isWholeNumber(data.revision)) {
      throw new Error("REVISION-INVALIDA");
    }

    validateDateAndDay(data.date, data.day);
    validateActiveStage(data.stage);
    validateItems(data.items);
    validateReturnedFull(data.items);

    const existing = await deliveryServices.findById(id);

    if (!existing) {
      throw new Error("REPARTO-NO-ENCONTRADO");
    }

    if (existing.status !== "active") {
      throw new DeliveryWithDocumentError("REPARTO-FINALIZADO", existing);
    }

    const saved = await deliveryServices.saveActive(id, data.revision, {
      stage: data.stage,
      date: data.date,
      day: data.day,
      items: data.items.map(itemFieldsOnly),
    });

    if (!saved) {
      // Otro dispositivo guardó antes (o se cerró en el medio).
      const current = await deliveryServices.findById(id);

      throw new DeliveryWithDocumentError(
        current?.status === "finalizado"
          ? "REPARTO-FINALIZADO"
          : "REVISION-DESACTUALIZADA",
        current,
      );
    }

    return saved;
  },

  // Finaliza el reparto y guarda su cierre. Idempotente: si ya estaba
  // finalizado con el mismo contenido devuelve yaAplicado; con contenido
  // distinto es un conflicto (no se crea ni se pisa nada).
  finish: async (
    id: string,
    data: FinishDeliveryData,
  ): Promise<DeliveryResult> => {
    validateClosing(data);

    const existing = await deliveryServices.findById(id);

    if (!existing) {
      throw new Error("REPARTO-NO-ENCONTRADO");
    }

    const receivedSignature = closingSignature(data);

    const compareWithExisting = (
      finished: DeliveryDocument,
    ): DeliveryResult => {
      if (!finished.closing) {
        throw new DeliveryWithDocumentError("CIERRE-CONFLICTO", finished);
      }

      if (closingSignature(finished.closing) !== receivedSignature) {
        throw new DeliveryWithDocumentError("CIERRE-CONFLICTO", finished);
      }

      return { delivery: finished, alreadyApplied: true };
    };

    if (existing.status === "finalizado") {
      return compareWithExisting(existing);
    }

    const closing: DeliveryClosing = {
      items: data.items.map((item) => ({
        ...itemFieldsOnly(item),
        sold: optional(item.sold) ?? undefined,
        registeredSold: optional(item.registeredSold) ?? undefined,
        soldByReturn: optional(item.soldByReturn) ?? undefined,
        difference: optional(item.difference) ?? undefined,
        amount: optional(item.amount) ?? undefined,
      })),
      saleTotal: data.saleTotal,
      paymentMethodTotals: data.paymentMethodTotals,
      hasDifferences: data.hasDifferences,
      differenceReason: data.hasDifferences
        ? (data.differenceReason ?? "").trim()
        : "",
      differenceDetail: data.hasDifferences
        ? (data.differenceDetail ?? "").trim()
        : "",
      finishedAt: new Date(),
    };

    const finished = await deliveryServices.finishActive(
      id,
      data.items.map(itemFieldsOnly),
      closing,
    );

    if (!finished) {
      // Otro envío lo cerró en el medio: se compara con lo guardado.
      const current = await deliveryServices.findById(id);

      if (current?.status === "finalizado") {
        return compareWithExisting(current);
      }

      throw new Error("REPARTO-NO-ENCONTRADO");
    }

    return { delivery: finished, alreadyApplied: false };
  },

  // Cierres históricos con la forma del historial local.
  listClosings: async (filter: {
    dateFrom?: string;
    dateTo?: string;
    day?: DeliveryDay;
    limit?: number;
  }): Promise<{ closings: ClosingRecord[]; quantity: number }> => {
    // Siempre acotado: sin `limit` se devuelven los 100 más recientes (el
    // orden es de más reciente a más antiguo); el máximo es 1000.
    const requestedLimit = Number(filter.limit);
    const limit = Number.isInteger(requestedLimit)
      ? Math.min(Math.max(requestedLimit, 1), MAX_CLOSINGS_LIMIT)
      : DEFAULT_CLOSINGS_LIMIT;

    const deliveries = await deliveryServices.listClosings({ ...filter, limit });
    const closings = deliveries
      .filter((delivery) => delivery.closing)
      .map(toClosingRecord);

    return { closings, quantity: closings.length };
  },
};

export {
  deliveryUseCases,
  DeliveryWithDocumentError,
  toClosingRecord,
};
export type {
  CreateDeliveryData,
  SaveDeliveryData,
  FinishDeliveryData,
  DeliveryResult,
  ClosingRecord,
  CurrentUser,
};
