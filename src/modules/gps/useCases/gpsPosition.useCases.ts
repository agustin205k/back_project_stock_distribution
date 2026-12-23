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
