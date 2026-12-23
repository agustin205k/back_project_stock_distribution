
import mongoose from "mongoose";
import { ReceiptCounterModel } from "../models/receiptCounter.model";
import {
  SaleModel,
  type Sale,
  type SaleDocument,
} from "../models/sale.model";

const saleService = {
  inTransaction: <T>(work: () => Promise<T>): Promise<T> =>
    mongoose.connection.transaction(work) as Promise<T>,

  nextReceiptNumber: async (): Promise<number> => {
    const counter = await ReceiptCounterModel.findOneAndUpdate(
      { _id: "ventas" },
      { $inc: { value: 1 } },
      { upsert: true, returnDocument: "after" },
    );

    return counter.value;
  },

  create: async (sale: Sale): Promise<SaleDocument> => {
    return await SaleModel.create(sale);
  },

  getById: async (id: string): Promise<SaleDocument | null> => {
    return await SaleModel.findById(id);
  },

  findByCliente: async (clientId: string): Promise<SaleDocument[]> => {
    return await SaleModel.find({ clientId }).sort({ createdAt: -1 });
  },

  findByReparto: async (
    clientId: string,
    date: string,
    deliverySignature: string,
  ): Promise<SaleDocument[]> => {
    return await SaleModel.find({
      clientId,
      date,
      deliverySignature,
    }).sort({ createdAt: 1 });
  },

  findBySolicitudId: async (
    requestId: string,
  ): Promise<SaleDocument | null> => {
    return await SaleModel.findOne({ requestId });
  },

  list: async (): Promise<SaleDocument[]> => {
    return await SaleModel.find().sort({ createdAt: -1 });
  },

  listSoldBetween: async (from: Date, to: Date): Promise<SaleDocument[]> => {
    return await SaleModel.find({
      status: "compro",
      updatedAt: { $gte: from, $lt: to },
    });
  },

  totalOfMonth: async (month: string): Promise<number> => {
    const [result] = await SaleModel.aggregate<{ total: number }>([
      {
        $match: {
          status: "compro",
          date: { $gte: `${month}-01`, $lte: `${month}-31` },
        },
      },
      { $group: { _id: null, total: { $sum: "$total" } } },
    ]);

    return result?.total ?? 0;
  },

  updatePending: async (
    id: string,
    data: Partial<Sale>,
  ): Promise<SaleDocument | null> => {
    return await SaleModel.findOneAndUpdate({ _id: id, status: { $ne: "compro" } }, { $set: data }, {
      returnDocument: "after",
      runValidators: true,
    });
  },

  deleteById: async (id: string): Promise<SaleDocument | null> => {
    return await SaleModel.findByIdAndDelete(id);
  },
};

export { saleService };
