import type { Request, Response } from "express";
import {
  accountMovementUseCases,
  UniqueKeyConflictError,
  type AccountMovementData,
} from "../useCases/accountMovement.useCases";
import { isDuplicateError } from "../../../shared/utils/withTransaction";
import type { Role } from "../../user/models/user.model";

type UserLocals = { id: string; role: Role };

function userOf(res: Response): UserLocals {
  const user = res.locals.user as UserLocals | undefined;

  if (!user) {
    throw new Error("SIN-SESION");
  }

  return user;
}

// Errores de negocio: código interno -> respuesta HTTP (mismo patrón
// que stock.controller.ts, con el campo `message`).
function respondError(res: Response, error: unknown, message: string): void {
  if (error instanceof Error) {
    if (error.message === "SIN-SESION") {
      res.status(401).json({ message: "Debés iniciar sesión para acceder" });
      return;
    }

    if (error.message === "CLIENTE-ID-REQUERIDO") {
      res.status(400).json({
        message: "Tenés que indicar el cliente del movimiento",
      });
      return;
    }

    if (error.message === "FECHA-INVALIDA") {
      res.status(400).json({ message: "La fecha no es válida" });
      return;
    }

    if (error.message === "TIPO-INVALIDO") {
      res.status(400).json({ message: "El tipo de movimiento no es válido" });
      return;
    }

    if (error.message === "IMPORTE-INVALIDO") {
      res.status(400).json({
        message: "El importe debe ser un número mayor que cero",
      });
      return;
    }

    if (error.message === "MEDIO-PAGO-REQUERIDO") {
      res.status(400).json({
        message: "Tenés que indicar el medio de pago",
      });
      return;
    }

    if (error.message === "MEDIO-PAGO-INVALIDO") {
      res.status(400).json({ message: "El medio de pago no es válido" });
      return;
    }

    if (error.message === "ALIAS-INVALIDO") {
      res.status(400).json({ message: "Ese alias no está agendado" });
      return;
    }

    if (error.message === "DESCRIPCION-REQUERIDA") {
      res.status(400).json({
        message: "Tenés que indicar una descripción del movimiento",
      });
      return;
    }

    if (error.message === "CLAVE-UNICA-REQUERIDA") {
      res.status(400).json({
        message: "La clave única del movimiento es obligatoria",
      });
      return;
    }

    // Misma clave con contenido distinto: no se crea nada y se devuelve
    // el movimiento ya guardado para identificar qué quedó registrado.
    if (error instanceof UniqueKeyConflictError) {
      res.status(409).json({
        message:
          "La clave única corresponde a un movimiento con datos distintos",
        code: "CLAVE-UNICA-CONFLICTO",
        movement: error.movement,
      });
      return;
    }

    // El índice único de claveUnica: si llegara acá (el use case ya lo
    // resuelve antes), se responde como duplicado y no se crea nada.
    if (isDuplicateError(error)) {
      res.status(409).json({
        message: "Este movimiento ya estaba registrado",
        code: "CLAVE-UNICA-CONFLICTO",
        movement: null,
      });
      return;
    }

    if (error.name === "ValidationError" || error.name === "CastError") {
      res.status(400).json({
        message: "Los datos enviados no son válidos",
      });
      return;
    }
  }

  res.status(500).json({ message: message });
}

const accountMovementControllers = {
  // GET /cuentas — todos los movimientos (con filtros opcionales).
  list: async (req: Request, res: Response): Promise<void> => {
    try {
      const { clientId, dateFrom, dateTo, limit } = req.query as {
        clientId?: string;
        dateFrom?: string;
        dateTo?: string;
        limit?: number;
      };

      const result = await accountMovementUseCases.list({
        clientId,
        dateFrom,
        dateTo,
        limit,
      });

      res.status(200).json(result);
    } catch (error) {
      respondError(res, error, "Error al listar los movimientos de cuenta");
    }
  },

  // GET /cuentas/cliente/:clienteId — movimientos de un cliente.
  listByClient: async (req: Request, res: Response): Promise<void> => {
    try {
      const clientId = req.params.clientId;

      if (typeof clientId !== "string" || clientId.length === 0) {
        res.status(400).json({
          message: "El identificador del cliente no es válido",
        });
        return;
      }

      const result = await accountMovementUseCases.list({ clientId });

      res.status(200).json(result);
    } catch (error) {
      respondError(res, error, "Error al listar los movimientos del cliente");
    }
  },

  // POST /cuentas — registrar un movimiento (deuda, pago o venta
  // cobrada). 201 = creado; 200 + yaAplicado = misma clave y mismo
  // contenido; 409 + CLAVE-UNICA-CONFLICTO = misma clave con contenido
  // distinto (no se crea nada).
  register: async (req: Request, res: Response): Promise<void> => {
    try {
      const user = userOf(res);
      const body = req.body as AccountMovementData;

      const result = await accountMovementUseCases.register(
        {
          clientId: body.clientId,
          date: body.date,
          type: body.type,
          amount: body.amount,
          paymentMethod: body.paymentMethod,
          transferAlias: body.transferAlias,
          description: body.description,
          reference: body.reference,
          uniqueKey: body.uniqueKey,
        },
        user,
      );

      if (result.alreadyApplied) {
        res.status(200).json({
          message: "El movimiento ya estaba registrado",
          alreadyApplied: true,
          movement: result.movement,
        });
        return;
      }

      res.status(201).json({
        message: "Movimiento registrado con éxito",
        alreadyApplied: false,
        movement: result.movement,
      });
    } catch (error) {
      respondError(res, error, "Movimiento no registrado");
    }
  },
};

export { accountMovementControllers };
