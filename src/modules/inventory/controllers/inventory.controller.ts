import { type Request, type Response } from "express";
import { inventoryUseCases, type MovementData } from "../useCases/inventory.useCases";
import { isTransactionsUnsupportedError } from "../../../shared/utils/withTransaction";
import type { Role } from "../../user/models/user.model";

type UserLocals = { id: string; role: Role };

function userOf(res: Response): UserLocals {
  const user = res.locals.user as UserLocals | undefined;

  if (!user) {
    throw new Error("SIN-SESION");
  }

  return user;
}

function respondError(res: Response, error: unknown, message: string): void {
  if (error instanceof Error) {
    if (error.message === "SIN-SESION") {
      res.status(401).json({ message: "Debés iniciar sesión para acceder" });
      return;
    }

    if (error.message === "SIN-PERMISOS") {
      res.status(403).json({
        message: "No tenés permisos para realizar esta acción",
      });
      return;
    }

    if (error.message === "TIPO-NO-HABILITADO") {
      res.status(400).json({
        message: "Tipo de movimiento no habilitado",
      });
      return;
    }

    if (error.message === "CANTIDAD-INVALIDA") {
      res.status(400).json({
        message: "La cantidad no es válida para este tipo de movimiento",
      });
      return;
    }

    if (error.message === "MOTIVO-REQUERIDO") {
      res.status(400).json({
        message: "Este movimiento requiere un motivo",
      });
      return;
    }

    if (error.message === "SKU-NO-CORRESPONDE") {
      res.status(400).json({
        message: "El SKU no corresponde a este tipo de movimiento",
      });
      return;
    }

    if (error.message === "CLIENTE-REQUERIDO") {
      res.status(400).json({
        message: "Este movimiento requiere indicar el cliente",
      });
      return;
    }

    if (error.message === "CLIENTE-NOT-FOUND") {
      res.status(404).json({
        message: "El cliente indicado no existe",
      });
      return;
    }

    if (error.message === "CLIENTE-SIN-ENVASES") {
      res.status(409).json({
        message:
          "El cliente no tiene suficientes unidades registradas para devolver",
      });
      return;
    }

    if (error.message === "COMPENSA-REQUERIDO") {
      res.status(400).json({
        message: "Indicá el movimiento que se desea compensar",
      });
      return;
    }

    if (error.message === "COMPENSA-NOT-FOUND") {
      res.status(404).json({
        message: "El movimiento a compensar no existe",
      });
      return;
    }

    if (error.message === "COMPENSA-SKU-DISTINTO") {
      res.status(400).json({
        message: "El movimiento a compensar corresponde a otro SKU",
      });
      return;
    }

    if (error.message === "COMPENSA-INVALIDA") {
      res.status(400).json({
        message: "No se puede compensar un movimiento compensatorio",
      });
      return;
    }

    if (error.message === "COMPENSA-REPETIDA") {
      res.status(409).json({
        message: "Ese movimiento ya fue compensado",
      });
      return;
    }

    if (error.message === "STOCK-INSUFICIENTE") {
      res.status(409).json({
        message: "Stock insuficiente en el depósito para este movimiento",
      });
      return;
    }

    if (error.message === "TRANSACCION-SIN-RESULTADO") {
      res.status(500).json({
        message: "La operación no produjo resultado",
      });
      return;
    }

    if (isTransactionsUnsupportedError(error)) {
      res.status(500).json({
        message:
          "STOCK-TRANSACCIONES-NO-DISPONIBLES: la base no soporta transacciones (se requiere replica set)",
      });
      return;
    }
  }

  res.status(500).json({ message: message });
}

const inventoryControllers = {
  getStock: async (_req: Request, res: Response) => {
    try {
      const stock = await inventoryUseCases.getStock();

      return res.status(200).json(stock);
    } catch (error) {
      respondError(res, error, "Error al obtener el stock");
    }
  },

  listMovements: async (req: Request, res: Response) => {
    try {
      const { sku, type, dateFrom, dateTo, limit } = req.query as {
        sku?: string;
        type?: string;
        dateFrom?: string;
        dateTo?: string;
        limit?: number;
      };

      const result = await inventoryUseCases.listMovements({
        sku: sku as never,
        type: type as never,
        dateFrom,
        dateTo,
        limit,
      });

      return res.status(200).json(result);
    } catch (error) {
      respondError(res, error, "Error al listar los movimientos");
    }
  },

  registerMovement: async (req: Request, res: Response) => {
    try {
      const user = userOf(res);
      const body = req.body as MovementData;

      const result = await inventoryUseCases.registerMovement(
        {
          type: body.type,
          sku: body.sku,
          quantity: body.quantity,
          origin: body.origin,
          destination: body.destination,
          reason: body.reason,
          requestId: body.requestId,
          compensates: body.compensates,
          clientId: body.clientId,
        },
        user,
      );

      if (result.alreadyApplied) {
        return res.status(200).json({
          message: "El movimiento ya estaba registrado",
          alreadyApplied: true,
          movement: result.movement,
          movements: result.movements,
          warehouse: result.warehouse,
        });
      }

      return res.status(201).json({
        message: "Movimiento registrado con éxito",
        alreadyApplied: false,
        movement: result.movement,
        movements: result.movements,
        warehouse: result.warehouse,
      });
    } catch (error) {
      respondError(res, error, "Movimiento no registrado");
    }
  },
};

export { inventoryControllers };
