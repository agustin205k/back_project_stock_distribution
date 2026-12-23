import {
  AccountMovementModel,
  type AccountMovement,
  type AccountMovementDocument,
} from "../models/accountMovement.model";

type AccountMovementsFilter = {
  clientId?: string;
  dateFrom?: string;
  dateTo?: string;
  limit?: number;
};

const accountMovementServices = {
  create: async (
    data: AccountMovement,
  ): Promise<AccountMovementDocument> => {
    return await AccountMovementModel.create(data);
  },

  findByUniqueKey: async (
    uniqueKey: string,
  ): Promise<AccountMovementDocument | null> => {
    return await AccountMovementModel.findOne({ uniqueKey });
  },

  list: async (
    filter: AccountMovementsFilter,
  ): Promise<AccountMovementDocument[]> => {
    const query: Record<string, unknown> = {};

    if (filter.clientId) {
      query.clientId = filter.clientId;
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

    const finalQuery = AccountMovementModel.find(query).sort({
      date: -1,
      createdAt: -1,
    });

    if (filter.limit) {
      finalQuery.limit(filter.limit);
    }

    return await finalQuery;
  },

  cashPaymentsBetween: async (from: Date, to: Date): Promise<number> => {
    const [result] = await AccountMovementModel.aggregate<{ total: number }>([
      {
        $match: {
          type: "pago",
          paymentMethod: "efectivo",
          createdAt: { $gte: from, $lt: to },
        },
      },
      { $group: { _id: null, total: { $sum: "$amount" } } },
    ]);

    return result?.total ?? 0;
  },
};

export { accountMovementServices };
export type { AccountMovementsFilter };
