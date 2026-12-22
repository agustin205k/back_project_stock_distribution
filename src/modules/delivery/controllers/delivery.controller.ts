import type { Request, Response } from "express";
import {
  deliveryUseCases,
  DeliveryWithDocumentError,
  type CreateDeliveryData,
  type FinishDeliveryData,
  type SaveDeliveryData,
} from "../useCases/delivery.useCases";
import type { DeliveryDay } from "../models/delivery.model";
import type { Role } from "../../user/models/user.model";

type UserLocals = { id: string; role: Role };

function userOf(res: Response): UserLocals {
  const user = res.locals.user as UserLocals | undefined;

  if (!user) {
    throw new Error("SIN-SESION");
  }

  return user;
}

const MESSAGES_400: Record<string, string> = {
  "CLAVE-UNICA-REQUERIDA": "La clave única del reparto es obligatoria",
  "FECHA-INVALIDA": "La fecha no es válida",
  "DIA-INVALIDO": "El día del reparto no es válido",
  "ETAPA-INVALIDA": "La etapa del reparto no es válida",
  "ITEMS-INVALIDOS": "Los productos del reparto no son válidos",
  "VUELTA-SUPERA-SALIDA":
    "Los productos llenos que volvieron no pueden superar los que salieron",
  "TOTALES-INVALIDOS": "Los totales del cierre no son válidos",
  "DIFERENCIAS-INVALIDAS": "Los datos de diferencias no son válidos",
  "MOTIVO-DIFERENCIA-REQUERIDO":
    "Si hay diferencias tenés que indicar el motivo y el detalle",
  "REVISION-INVALIDA": "La revisión del reparto no es válida",
};

// Errores de negocio: código interno -> respuesta HTTP (mismo patrón que
// movimientoCuenta.controller.ts, con el campo `message`). Los conflictos
// devuelven `reparto` para que el dispositivo adopte lo guardado.
function respondError(res: Response, error: unknown, message: string): void {
  if (error instanceof DeliveryWithDocumentError) {
    const conflicts: Record<string, string> = {
      "CLAVE-UNICA-CONFLICTO":
        "La clave única corresponde a un reparto con datos distintos",
      "REPARTO-ACTIVO-EXISTENTE": "Ya hay un reparto activo",
      "REVISION-DESACTUALIZADA":
        "El reparto fue modificado desde otro dispositivo",
      "REPARTO-FINALIZADO": "El reparto ya está finalizado",
      "CIERRE-CONFLICTO":
        "El reparto ya fue finalizado con datos distintos",
    };

    res.status(409).json({
      message: conflicts[error.message] ?? "Conflicto con el reparto",
      code: error.message,
      delivery: error.delivery,
    });
    return;
  }

  if (error instanceof Error) {
    if (error.message === "SIN-SESION") {
      res.status(401).json({ message: "Debés iniciar sesión para acceder" });
      return;
    }

    if (error.message === "REPARTO-NO-ENCONTRADO") {
      res.status(404).json({ message: "No se encontró el reparto" });
      return;
    }

    const message400 = MESSAGES_400[error.message];

    if (message400) {
      res.status(400).json({ message: message400, code: error.message });
      return;
    }

    if (error.name === "ValidationError" || error.name === "CastError") {
      res.status(400).json({ message: "Los datos enviados no son válidos" });
      return;
    }
  }

  res.status(500).json({ message: message });
}

const deliveryControllers = {
  // GET /repartos/activo — reparto activo o null.
  getActive: async (_req: Request, res: Response): Promise<void> => {
    try {
      const delivery = await deliveryUseCases.getActive();

      res.status(200).json({ delivery });
    } catch (error) {
      respondError(res, error, "Error al obtener el reparto activo");
    }
  },

  // POST /deliveries — crea el reparto activo. 201 = creado; 200 +
  // yaAplicado = misma clave y mismos datos; 409 = conflicto.
  create: async (req: Request, res: Response): Promise<void> => {
    try {
      const user = userOf(res);
      const body = req.body as CreateDeliveryData;

      const result = await deliveryUseCases.create(
        {
          uniqueKey: body.uniqueKey,
          stage: body.stage,
          date: body.date,
          day: body.day,
          items: body.items,
          employee: body.employee,
        },
        user,
      );

      res.status(result.alreadyApplied ? 200 : 201).json({
        message: result.alreadyApplied
          ? "El reparto ya estaba registrado"
          : "Reparto creado con éxito",
        alreadyApplied: result.alreadyApplied,
        delivery: result.delivery,
      });
    } catch (error) {
      respondError(res, error, "Reparto no creado");
    }
  },

  // PATCH /repartos/:id — guarda el estado del reparto activo.
  save: async (req: Request, res: Response): Promise<void> => {
    try {
      userOf(res);
      const body = req.body as SaveDeliveryData;
      const id = String(req.params.id);

      const delivery = await deliveryUseCases.save(id, {
        revision: body.revision,
        stage: body.stage,
        date: body.date,
        day: body.day,
        items: body.items,
      });

      res.status(200).json({
        message: "Reparto guardado con éxito",
        delivery,
      });
    } catch (error) {
      respondError(res, error, "Reparto no guardado");
    }
  },

  // POST /repartos/:id/finalizar — cierra el reparto. 200 con
  // yaAplicado indica si ya estaba finalizado con el mismo contenido.
  finish: async (req: Request, res: Response): Promise<void> => {
    try {
      userOf(res);
      const body = req.body as FinishDeliveryData;
      const id = String(req.params.id);

      const result = await deliveryUseCases.finish(id, {
        items: body.items,
        saleTotal: body.saleTotal,
        paymentMethodTotals: body.paymentMethodTotals,
        hasDifferences: body.hasDifferences,
        differenceReason: body.differenceReason,
        differenceDetail: body.differenceDetail,
      });

      res.status(200).json({
        message: result.alreadyApplied
          ? "El reparto ya estaba finalizado"
          : "Reparto finalizado con éxito",
        alreadyApplied: result.alreadyApplied,
        delivery: result.delivery,
      });
    } catch (error) {
      respondError(res, error, "Reparto no finalizado");
    }
  },

  // GET /deliveries?... — cierres históricos con la forma del historial
  // local.
  listClosings: async (req: Request, res: Response): Promise<void> => {
    try {
      const { dateFrom, dateTo, day, limit } = req.query as {
        dateFrom?: string;
        dateTo?: string;
        day?: DeliveryDay;
        limit?: number;
      };

      const result = await deliveryUseCases.listClosings({
        dateFrom,
        dateTo,
        day,
        limit,
      });

      res.status(200).json(result);
    } catch (error) {
      respondError(res, error, "Error al listar los cierres de reparto");
    }
  },
};

export { deliveryControllers };
