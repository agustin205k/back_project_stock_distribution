import type { ClientSession } from "mongoose";
import {
  StockMovementModel,
  type StockMovement,
  type StockMovementDocument,
  type SkuStock,
  type StockMovementType,
} from "../models/stockMovement.model";

// El servidor de Vercel está en UTC: los días se cuentan en hora de Argentina.
const ARGENTINA_OFFSET = "-03:00";

type MovementsFilter = {
  sku?: SkuStock;
  type?: StockMovementType;
  dateFrom?: string;
  dateTo?: string;
  limit?: number;
};

const stockMovementServices = {
  /** Indica si el movimiento ya fue compensado. */
  isCompensated: async (
    id: string,
    session?: ClientSession,
  ): Promise<boolean> => {
    const found = await StockMovementModel.exists({ compensates: id }).session(
      session ?? null,
    );

    return found !== null;
  },

  create: async (
    data: StockMovement,
    session?: ClientSession,
  ): Promise<StockMovementDocument> => {
    const [movement] = await StockMovementModel.create([data], {
      session,
    });

    return movement;
  },

  findByRequestAndSku: async (
    requestId: string,
    sku: SkuStock,
  ): Promise<StockMovementDocument | null> => {
    return await StockMovementModel.findOne({ requestId, sku });
  },

  findById: async (
    id: string,
  ): Promise<StockMovementDocument | null> => {
    return await StockMovementModel.findById(id);
  },

  list: async (
    filter: MovementsFilter,
  ): Promise<StockMovementDocument[]> => {
    const query: Record<string, unknown> = {};

    if (filter.sku) {
      query.sku = filter.sku;
    }

    if (filter.type) {
      query.type = filter.type;
    }

    if (filter.dateFrom || filter.dateTo) {
      const range: Record<string, Date> = {};

      if (filter.dateFrom) {
        range.$gte = new Date(`${filter.dateFrom}T00:00:00${ARGENTINA_OFFSET}`);
      }

      if (filter.dateTo) {
        range.$lte = new Date(`${filter.dateTo}T23:59:59.999${ARGENTINA_OFFSET}`);
      }

      query.date = range;
    }

    return await StockMovementModel.find(query)
      .sort({ date: -1, createdAt: -1 })
      .limit(filter.limit ?? 100);
  },

  writeOffTotals: async (): Promise<Record<string, number>> => {
    const collectionName = StockMovementModel.collection.name;

    const rows = await StockMovementModel.aggregate<{
      _id: string;
      total: number;
    }>([
      { $match: { $or: [{ type: "baja" }, { type: "compensatorio" }] } },
      {
        $lookup: {
          from: collectionName,
          localField: "compensates",
          foreignField: "_id",
          as: "original",
        },
      },
      {
        $match: {
          $or: [
            { type: "baja" },
            { $and: [{ type: "compensatorio" }, { "original.type": "baja" }] },
          ],
        },
      },
      {
        $addFields: {
          originalQuantity: { $first: "$original.quantity" },
        },
      },
      {
        $project: {
          sku: 1,
          contribution: {
            $cond: [
              { $eq: ["$type", "baja"] },
              { $abs: "$quantity" },
              { $multiply: [-1, { $abs: { $ifNull: ["$originalQuantity", 0] } }] },
            ],
          },
        },
      },
      { $group: { _id: "$sku", total: { $sum: "$contribution" } } },
    ]);

    const totals: Record<string, number> = {};

    for (const row of rows) {
      if (row.total !== 0) {
        totals[row._id] = row.total;
      }
    }

    return totals;
  },
};

export { stockMovementServices };
export type { MovementsFilter };
