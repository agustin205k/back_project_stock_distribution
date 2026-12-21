
import {
  SaleModel,
  type Sale,
  type SaleDocument,
} from "../models/sale.model";

const saleService = {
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

  // Actualizar una visita o venta.
  update: async (
    id: string,
    data: Partial<Sale>,
  ): Promise<SaleDocument | null> => {
    return await SaleModel.findByIdAndUpdate(id, data, {
      new: true,
      runValidators: true,
    });
  },

  // Eliminar una visita o venta.
  deleteById: async (id: string): Promise<SaleDocument | null> => {
    return await SaleModel.findByIdAndDelete(id);
  },
};

export { saleService };
