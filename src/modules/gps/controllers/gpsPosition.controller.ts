import type { Request, Response } from "express";
import {
  gpsPositionUseCases,
  type RegisterPositionData,
} from "../useCases/gpsPosition.useCases";
import type { Role } from "../../user/models/user.model";

type UserLocals = { id: string; role: Role };

const DEFAULT_LIMIT = 300;
// El historial pide el recorrido completo de un reparto.
const DEFAULT_HISTORY_LIMIT = 5000;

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

    if (error.message === "REPARTO-NO-ACTIVO") {
      res.status(409).json({
        message: "No hay un reparto activo al que asociar la posición",
        code: error.message,
      });
      return;
    }

    if (error.message === "FECHA-SENIAL-INVALIDA") {
      res.status(400).json({
        message: "La fecha de la señal no es válida",
        code: error.message,
      });
      return;
    }

    if (error.name === "ValidationError") {
      res.status(400).json({ message: "La posición no es válida" });
      return;
    }
  }

  res.status(500).json({ message: message });
}

const gpsPositionControllers = {
  // POST /gps/posiciones — guarda una posición en el reparto activo.
  register: async (req: Request, res: Response): Promise<void> => {
    try {
      const user = userOf(res);
      const body = req.body as RegisterPositionData;

      const position = await gpsPositionUseCases.register(user.id, {
        lat: body.lat,
        lng: body.lng,
        precision: body.precision,
        speed: body.speed,
        recordedAt: body.recordedAt,
      });

      res.status(201).json({ message: "Posición registrada", position });
    } catch (error) {
      respondError(res, error, "Error al registrar la posición");
    }
  },

  // GET /gps/reparto/:claveUnica — recorrido de un reparto (el activo o uno
  // ya finalizado), de la posición más vieja a la más nueva.
  getByDelivery: async (req: Request, res: Response): Promise<void> => {
    try {
      const limit =
        typeof req.query.limit === "number"
          ? req.query.limit
          : DEFAULT_HISTORY_LIMIT;

      const result = await gpsPositionUseCases.getByDelivery(
        String(req.params.uniqueKey),
        limit,
      );

      res.status(200).json(result);
    } catch (error) {
      respondError(res, error, "Error al obtener el recorrido del reparto");
    }
  },

  // GET /gps/activo — recorrido del reparto activo (la más nueva al final).
  getActive: async (req: Request, res: Response): Promise<void> => {
    try {
      const limit =
        typeof req.query.limit === "number"
          ? req.query.limit
          : DEFAULT_LIMIT;

      const result = await gpsPositionUseCases.getActive(limit);

      res.status(200).json(result);
    } catch (error) {
      respondError(res, error, "Error al obtener el recorrido");
    }
  },
};

export { gpsPositionControllers };
