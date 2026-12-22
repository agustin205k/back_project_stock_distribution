import { Types } from "mongoose";
import {
  ACCOUNT_MOVEMENT_TYPES,
  PAYMENT_METHODS,
  type AccountMovementDocument,
  type AccountMovementType,
  type AccountPaymentMethod,
} from "../models/accountMovement.model";
import { accountMovementServices } from "../services/accountMovement.service";
import { transferAliasService } from "../../transferAlias/services/transferAlias.service";
import { isDuplicateError } from "../../../shared/utils/withTransaction";
import type { Role } from "../../user/models/user.model";

type CurrentUser = { id: string; role: Role };

type AccountMovementData = {
  clientId: string;
  date: string;
  type: AccountMovementType;
  amount: number;
  paymentMethod?: AccountPaymentMethod;
  transferAlias?: string;
  description: string;
  reference?: string;
  uniqueKey: string;
};

type RegisterResult = {
  movement: AccountMovementDocument;
  alreadyApplied: boolean;
};

// Conflicto de idempotencia: la clave ya existía pero con contenido
// distinto. Lleva el movimiento guardado para que la respuesta muestre
// qué quedó registrado.
class UniqueKeyConflictError extends Error {
  readonly movement: AccountMovementDocument;

  constructor(movement: AccountMovementDocument) {
    super("CLAVE-UNICA-CONFLICTO");
    this.name = "ConflictoClaveUnicaError";
    this.movement = movement;
  }
}

function normalizeText(value: string | undefined): string | undefined {
  const text = value?.trim();
  return text ? text : undefined;
}

function aliasOf(data: AccountMovementData): string | undefined {
  return data.paymentMethod === "transferencia"
    ? normalizeText(data.transferAlias)?.toLowerCase()
    : undefined;
}

// Compara el contenido recibido con el ya guardado, sin tocar usuarioId
// ni timestamps. En "deuda" el medio de pago es opcional: si alguno de
// los dos lados no lo trae, no hay conflicto por ese campo.
function contentMatches(
  existing: AccountMovementDocument,
  data: AccountMovementData,
): boolean {
  if (existing.clientId.trim() !== data.clientId.trim()) {
    return false;
  }

  if (existing.date !== data.date) {
    return false;
  }

  if (existing.type !== data.type) {
    return false;
  }

  if (existing.amount !== data.amount) {
    return false;
  }

  const existingMethod = normalizeText(existing.paymentMethod);
  const receivedMethod = normalizeText(data.paymentMethod);

  if (data.type === "deuda") {
    if (
      existingMethod !== undefined &&
      receivedMethod !== undefined &&
      existingMethod !== receivedMethod
    ) {
      return false;
    }
  } else if (existingMethod !== receivedMethod) {
    return false;
  }

  if (
    normalizeText(existing.reference) !==
    normalizeText(data.reference)
  ) {
    return false;
  }

  if ((existing.transferAlias ?? "") !== (aliasOf(data) ?? "")) {
    return false;
  }

  if (existing.description.trim() !== data.description.trim()) {
    return false;
  }

  return true;
}

// Validaciones de estructura (sin reglas comerciales nuevas): el saldo
// y las fórmulas de deuda/pago siguen viviendo en el frontend.
function validateData(data: AccountMovementData): void {
  if (
    typeof data.clientId !== "string" ||
    data.clientId.trim().length === 0
  ) {
    throw new Error("CLIENTE-ID-REQUERIDO");
  }

  if (
    typeof data.date !== "string" ||
    !/^\d{4}-\d{2}-\d{2}$/.test(data.date)
  ) {
    throw new Error("FECHA-INVALIDA");
  }

  const verifiedDate = new Date(`${data.date}T00:00:00.000Z`);

  if (
    Number.isNaN(verifiedDate.getTime()) ||
    verifiedDate.toISOString().slice(0, 10) !== data.date
  ) {
    throw new Error("FECHA-INVALIDA");
  }

  if (!ACCOUNT_MOVEMENT_TYPES.includes(data.type)) {
    throw new Error("TIPO-INVALIDO");
  }

  if (
    typeof data.amount !== "number" ||
    !Number.isFinite(data.amount) ||
    data.amount <= 0
  ) {
    throw new Error("IMPORTE-INVALIDO");
  }

  // El medio de pago corresponde a los cobros: es obligatorio en "pago"
  // y "venta-cobrada"; en "deuda" queda opcional.
  if (data.type === "pago" || data.type === "venta-cobrada") {
    if (!data.paymentMethod) {
      throw new Error("MEDIO-PAGO-REQUERIDO");
    }
  }

  if (data.paymentMethod !== undefined && !PAYMENT_METHODS.includes(data.paymentMethod)) {
    throw new Error("MEDIO-PAGO-INVALIDO");
  }

  if (
    typeof data.description !== "string" ||
    data.description.trim().length === 0
  ) {
    throw new Error("DESCRIPCION-REQUERIDA");
  }

  if (
    typeof data.uniqueKey !== "string" ||
    data.uniqueKey.trim().length === 0
  ) {
    throw new Error("CLAVE-UNICA-REQUERIDA");
  }
}

const accountMovementUseCases = {
  register: async (
    data: AccountMovementData,
    user: CurrentUser,
  ): Promise<RegisterResult> => {
    validateData(data);

    const uniqueKey = data.uniqueKey.trim();

    // 1. Idempotencia por consulta previa: si esta clave ya se registró
    //    con el mismo contenido, se devuelve el movimiento existente sin
    //    duplicarlo; si el contenido difiere, es un conflicto.
    const existing =
      await accountMovementServices.findByUniqueKey(uniqueKey);

    if (existing) {
      if (!contentMatches(existing, data)) {
        throw new UniqueKeyConflictError(existing);
      }

      return { movement: existing, alreadyApplied: true };
    }

    const transferAlias = aliasOf(data);

    if (transferAlias && !(await transferAliasService.findByAlias(transferAlias))) {
      throw new Error("ALIAS-INVALIDO");
    }

    try {
      const movement = await accountMovementServices.create({
        clientId: data.clientId.trim(),
        date: data.date,
        type: data.type,
        amount: data.amount,
        paymentMethod: data.paymentMethod,
        transferAlias,
        description: data.description.trim(),
        reference: data.reference?.trim() || undefined,
        uniqueKey,
        userId: new Types.ObjectId(user.id),
      });

      return { movement, alreadyApplied: false };
    } catch (error) {
      // 2. Si dos envíos simultáneos cruzaron la guarda, el índice único
      //    devuelve el error 11000: se reconsulta y se responde que ya
      //    estaba aplicado (el documento no se duplicó). Mismo criterio
      //    que en la consulta previa: contenido distinto = conflicto.
      if (isDuplicateError(error)) {
        const prior =
          await accountMovementServices.findByUniqueKey(uniqueKey);

        if (prior) {
          if (!contentMatches(prior, data)) {
            throw new UniqueKeyConflictError(prior);
          }

          return { movement: prior, alreadyApplied: true };
        }
      }

      throw error;
    }
  },

  list: async (filter: {
    clientId?: string;
    dateFrom?: string;
    dateTo?: string;
    limit?: number;
  }): Promise<{ movements: AccountMovementDocument[]; quantity: number }> => {
    const movements = await accountMovementServices.list(filter);

    return { movements, quantity: movements.length };
  },
};

export { accountMovementUseCases, UniqueKeyConflictError };
export type { AccountMovementData, RegisterResult, CurrentUser };
