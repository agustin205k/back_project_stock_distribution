import { Types } from "mongoose";
import {
  DeliveryModel,
  type Delivery,
  type DeliveryDocument,
  type DeliveryClosing,
  type DeliveryDay,
  type DeliveryStage,
  type DeliveryItem,
} from "../models/delivery.model";

type CreationData = Pick<
  Delivery,
  "uniqueKey" | "stage" | "date" | "day" | "items" | "userId" | "employee"
>;

type SaveData = {
  stage: DeliveryStage;
  date: string;
  day: DeliveryDay;
  items: DeliveryItem[];
};

type ClosingsFilter = {
  dateFrom?: string;
  dateTo?: string;
  day?: DeliveryDay;
  limit?: number;
};

const deliveryServices = {
  // Crear un reparto activo (un solo documento: atómico por sí mismo).
  create: async (data: CreationData): Promise<DeliveryDocument> => {
    return await DeliveryModel.create({
      ...data,
      status: "active",
      revision: 0,
    });
  },

  findById: async (id: string): Promise<DeliveryDocument | null> => {
    if (!Types.ObjectId.isValid(id)) {
      return null;
    }

    return await DeliveryModel.findById(id);
  },

  findByUniqueKey: async (
    uniqueKey: string,
  ): Promise<DeliveryDocument | null> => {
    return await DeliveryModel.findOne({ uniqueKey });
  },

  findActive: async (): Promise<DeliveryDocument | null> => {
    return await DeliveryModel.findOne({ status: "active" });
  },

  // Guarda el estado del reparto activo sólo si la revisión coincide con
  // la que conoce el cliente. Devuelve null si no hubo coincidencia
  // (otro dispositivo guardó antes, o el reparto ya no está activo).
  saveActive: async (
    id: string,
    baseRevision: number,
    data: SaveData,
  ): Promise<DeliveryDocument | null> => {
    return await DeliveryModel.findOneAndUpdate(
      { _id: id, status: "active", revision: baseRevision },
      { $set: data, $inc: { revision: 1 } },
      { returnDocument: "after", runValidators: true },
    );
  },

  // Cierra el reparto activo. Devuelve null si ya no estaba activo.
  finishActive: async (
    id: string,
    items: DeliveryItem[],
    closing: DeliveryClosing,
  ): Promise<DeliveryDocument | null> => {
    return await DeliveryModel.findOneAndUpdate(
      { _id: id, status: "active" },
      {
        $set: { status: "finalizado", stage: "finalizado", items, closing },
        $inc: { revision: 1 },
      },
      { returnDocument: "after", runValidators: true },
    );
  },

  // Cierres históricos: la fecha es texto YYYY-MM-DD, así que $gte/$lte
  // ordena cronológicamente.
  listClosings: async (
    filter: ClosingsFilter,
  ): Promise<DeliveryDocument[]> => {
    const query: Record<string, unknown> = { status: "finalizado" };

    if (filter.day) {
      query.day = filter.day;
    }

    if (filter.dateFrom || filter.dateTo) {
      const range: Record<string, string> = {};

      if (filter.dateFrom) {
        range.$gte = filter.dateFrom;
      }

      if (filter.dateTo) {
        range.$lte = filter.dateTo;
      }

      query.date = range;
    }

    const finalQuery = DeliveryModel.find(query).sort({
      date: -1,
      createdAt: -1,
    });

    if (filter.limit) {
      finalQuery.limit(filter.limit);
    }

    return await finalQuery;
  },
};

export { deliveryServices };
export type { CreationData, SaveData, ClosingsFilter };
