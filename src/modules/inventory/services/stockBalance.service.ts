import type { ClientSession } from "mongoose";
import {
  StockBalanceModel,
  STOCK_BALANCES_ID,
  emptyWarehouse,
  type StockBalancesDocument,
} from "../models/stockBalance.model";
import type { SkuStock } from "../models/stockMovement.model";

const stockBalanceServices = {
  getOrCreate: async (
    session?: ClientSession,
  ): Promise<StockBalancesDocument> => {
    const existing = await StockBalanceModel.findById(STOCK_BALANCES_ID).session(
      session ?? null,
    );

    if (existing) {
      return existing;
    }

    try {
      const [created] = await StockBalanceModel.create(
        [
          {
            _id: STOCK_BALANCES_ID,
            warehouse: emptyWarehouse(),
            thresholds: {},
          },
        ],
        { session },
      );

      return created;
    } catch (error) {
      const doc = await StockBalanceModel.findById(STOCK_BALANCES_ID).session(
        session ?? null,
      );

      if (doc) {
        return doc;
      }

      throw error;
    }
  },

  applyDelta: async (
    sku: SkuStock,
    delta: number,
    session?: ClientSession,
  ): Promise<StockBalancesDocument | null> => {
    const filter: Record<string, unknown> = { _id: STOCK_BALANCES_ID };

    if (delta < 0) {
      filter[`warehouse.${sku}`] = { $gte: Math.abs(delta) };
    }

    return await StockBalanceModel.findOneAndUpdate(
      filter,
      { $inc: { [`warehouse.${sku}`]: delta } },
      { returnDocument: "after", session },
    );
  },
};

export { stockBalanceServices };
