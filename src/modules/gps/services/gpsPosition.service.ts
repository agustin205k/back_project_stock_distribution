import { Types } from "mongoose";
import {
  GpsPositionModel,
  type GpsPositionDocument,
} from "../models/gpsPosition.model";

type PositionData = {
  uniqueKey: string;
  lat: number;
  lng: number;
  precision: number | null;
  speed: number | null;
  recordedAt: Date;
  userId: string;
};

const gpsPositionServices = {
  create: async (data: PositionData): Promise<GpsPositionDocument> => {
    return await GpsPositionModel.create({
      ...data,
      userId: new Types.ObjectId(data.userId),
    });
  },

  // Las últimas `limite` posiciones del reparto, de la más vieja a la más
  // nueva (el orden en que se dibuja el recorrido).
  latestOfDelivery: async (
    uniqueKey: string,
    limit: number,
  ): Promise<GpsPositionDocument[]> => {
    const recent = await GpsPositionModel.find({ uniqueKey })
      .sort({ recordedAt: -1 })
      .limit(limit);

    return recent.reverse();
  },
};

export { gpsPositionServices };
export type { PositionData };
