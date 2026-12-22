
import mongoose from "mongoose";
import { ReceiptCounterModel } from "../models/receiptCounter.model";
import {
  SaleModel,
  type Sale,
  type SaleDocument,
} from "../models/sale.model";

const saleService = {
  // Todo o nada: los servicios de adentro se suman solos a la transacción.
  inTransaction: <T>(work: () => Promise<T>): Promise<T> =>
    mongoose.connection.transaction(work) as Promise<T>,

  // Siguiente número de boleta.
  nextReceiptNumber: async (): Promise<number> => {
    const counter = await ReceiptCounterModel.findOneAndUpdate(
      { _id: "ventas" },
      { $inc: { value: 1 } },
      { upsert: true, returnDocument: "after" },
    );

    return counter.value;
  },

  // Crear una visita o venta.
  create: async (sale: Sale): Promise<SaleDocument> => {
    return await SaleModel.create(sale);
  },

  // Buscar una visita o venta por su ID.
  getById: async (id: string): Promise<SaleDocument | null> => {
    return await SaleModel.findById(id);
  },

  // Buscar las visitas de un cliente.
  findByCliente: async (clientId: string): Promise<SaleDocument[]> => {
    return await SaleModel.find({ clientId }).sort({ createdAt: -1 });
  },

  // Buscar las visitas de un cliente en un reparto específico
  // (misma clave que usaba el índice único: clienteId + fecha + repartoFirma).
  findByReparto: async (
    clientId: string,
    date: string,
    deliverySignature: string,
  ): Promise<SaleDocument[]> => {
    // Orden ascendente: la visita más antigua queda primero.
    return await SaleModel.find({
      clientId,
      date,
      deliverySignature,
    }).sort({ createdAt: 1 });
  },

  // Buscar una venta por su clave de idempotencia.
  findBySolicitudId: async (
    requestId: string,
  ): Promise<SaleDocument | null> => {
    return await SaleModel.findOne({ requestId });
  },

  // Listar todas las visitas y ventas.
  list: async (): Promise<SaleDocument[]> => {
    return await SaleModel.find().sort({ createdAt: -1 });
  },

  // Ventas concretadas en un período. Una visita pasa a "compro" una sola
  // vez y después no se edita, así que updatedAt es el momento de la venta
  // aunque la visita se haya creado antes.
  listSoldBetween: async (from: Date, to: Date): Promise<SaleDocument[]> => {
    return await SaleModel.find({
      status: "compro",
      updatedAt: { $gte: from, $lt: to },
    });
  },

  // Total vendido en un mes (AAAA-MM), en pesos.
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

  // Actualizar una visita sin compra. Devuelve null si otro dispositivo ya
  // registró la compra: nunca se pisa una venta cerrada.
  updatePending: async (
    id: string,
    data: Partial<Sale>,
  ): Promise<SaleDocument | null> => {
    return await SaleModel.findOneAndUpdate({ _id: id, status: { $ne: "compro" } }, { $set: data }, {
      returnDocument: "after",
      runValidators: true,
    });
  },

  // Eliminar una visita o venta.
  deleteById: async (id: string): Promise<SaleDocument | null> => {
    return await SaleModel.findByIdAndDelete(id);
  },
};

export { saleService };
