import { model, Schema, type HydratedDocument } from "mongoose";
import { SKUS, type SkuStock } from "./stockMovement.model";

const STOCK_BALANCES_ID = "stock-saldos";

interface StockBalances {
  _id: string;
  warehouse: Record<SkuStock, number>;
  thresholds: Record<string, number>;
  updatedAt?: Date;
}

function emptyWarehouse(): Record<SkuStock, number> {
  const warehouse = {} as Record<SkuStock, number>;

  for (const sku of SKUS) {
    warehouse[sku] = 0;
  }

  return warehouse;
}

const stockBalanceSchema = new Schema<StockBalances>(
  {
    _id: { type: String, required: true },
    warehouse: {
      type: Schema.Types.Mixed,
      required: true,
      default: emptyWarehouse,
    },
    thresholds: {
      type: Schema.Types.Mixed,
      required: true,
      default: () => ({}),
    },
  },
  { timestamps: true },
);

type StockBalancesDocument = HydratedDocument<StockBalances>;

const StockBalanceModel = model<StockBalances>("StockBalance", stockBalanceSchema);

export type { StockBalances, StockBalancesDocument };
export { StockBalanceModel, STOCK_BALANCES_ID, emptyWarehouse };
