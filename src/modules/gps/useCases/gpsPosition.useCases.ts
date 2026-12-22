import { gpsPositionServices } from "../services/gpsPosition.service";
import { deliveryServices } from "../../delivery/services/delivery.service";
import type { GpsPositionDocument } from "../models/gpsPosition.model";

type RegisterPositionData = {
  lat: number;
  lng: number;
  precision?: number | null;
  speed?: number | null;
  recordedAt?: Date;
};

type PublicPosition = {
  lat: number;
  lng: number;
  precision: number | null;
  speed: number | null;
  recordedAt: Date;
};

type ActiveResult = {
  uniqueKey: string | null;
  positions: PublicPosition[];
};

// Una señal puede llegar tarde (sin conexión), pero no de hace más de un
// día ni del futuro: son fechas mal puestas del dispositivo.
const MAX_AGE_MS = 24 * 60 * 60 * 1000;
const MAX_AHEAD_MS = 5 * 60 * 1000;

function aPublica(position: GpsPositionDocument): PublicPosition {
  return {
    lat: position.lat,
    lng: position.lng,
    precision: position.precision ?? null,
    speed: position.speed ?? null,
    recordedAt: position.recordedAt,
  };
}

const gpsPositionUseCases = {
  // Guarda una posición en el reparto activo. Si no hay reparto activo no
  // hay a qué asociarla.
  register: async (
    userId: string,
    data: RegisterPositionData,
  ): Promise<PublicPosition> => {
    const delivery = await deliveryServices.findActive();

    if (!delivery) {
      throw new Error("REPARTO-NO-ACTIVO");
    }

    const now = Date.now();
    const recordedAt = data.recordedAt ?? new Date(now);
    const difference = now - recordedAt.getTime();

    if (
      Number.isNaN(difference) ||
      difference > MAX_AGE_MS ||
      difference < -MAX_AHEAD_MS
    ) {
      throw new Error("FECHA-SENIAL-INVALIDA");
    }

    const saved = await gpsPositionServices.create({
      uniqueKey: delivery.uniqueKey,
      lat: data.lat,
      lng: data.lng,
      precision: data.precision ?? null,
      speed: data.speed ?? null,
      recordedAt,
      userId,
    });

    return aPublica(saved);
  },

  // Recorrido de un reparto cualquiera (por ejemplo, uno ya finalizado,
  // para verlo en el historial). Sólo lectura.
  getByDelivery: async (
    uniqueKey: string,
    limit: number,
  ): Promise<ActiveResult> => {
    const positions = await gpsPositionServices.latestOfDelivery(
      uniqueKey,
      limit,
    );

    return { uniqueKey, positions: positions.map(aPublica) };
  },

  // Recorrido del reparto activo (o vacío si no hay ninguno).
  getActive: async (limit: number): Promise<ActiveResult> => {
    const delivery = await deliveryServices.findActive();

    if (!delivery) {
      return { uniqueKey: null, positions: [] };
    }

    const positions = await gpsPositionServices.latestOfDelivery(
      delivery.uniqueKey,
      limit,
    );

    return {
      uniqueKey: delivery.uniqueKey,
      positions: positions.map(aPublica),
    };
  },
};

export { gpsPositionUseCases };
export type { RegisterPositionData, PublicPosition, ActiveResult };
