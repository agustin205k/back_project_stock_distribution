
import type { ClientSession } from "mongoose";
import {
  type Client,
  ClientModel,
  type ClientDocument,
} from "../models/client.model";
import { escapeRegExp } from "../../../shared/utils/text.util";

type ContainerField =
  | "sodaContainers"
  | "containers12L"
  | "containers20L"
  | "naturalDispenser"
  | "hotColdDispenser";

type SubtractionResult =
  | { status: "ok"; client: ClientDocument }
  | { status: "NOT-FOUND" }
  | { status: "SIN-ENVASES" };

const clientsServices = {
  create: async (
    client: Client,
    session?: ClientSession,
  ): Promise<ClientDocument> => {
    const [created] = await ClientModel.create([client], { session });

    return created;
  },

  getById: async (id: string): Promise<ClientDocument | null> => {
    return await ClientModel.findById(id);
  },

  // Igual que getById, pero trae también el publicId de la foto (que
  // normalmente no se devuelve).
  getByIdWithPhoto: async (id: string): Promise<ClientDocument | null> => {
    return await ClientModel.findById(id).select("+photoPublicId");
  },

  findByName: async (name: string): Promise<ClientDocument | null> => {
    return await ClientModel.findOne({
      name: { $regex: `^${escapeRegExp(String(name).trim())}$`, $options: "i" },
    });
  },

  update: async (
    id: string,
    client: Partial<Client>,
    session?: ClientSession,
  ): Promise<ClientDocument | null> => {
    return await ClientModel.findByIdAndUpdate(id, { $set: client }, {
      returnDocument: "after",
      runValidators: true,
      session,
    });
  },

  list: async (): Promise<ClientDocument[]> => {
    return await ClientModel.find();
  },

  deleteById: async (id: string): Promise<ClientDocument | null> => {
    return await ClientModel.findByIdAndDelete(id);
  },

  // Suma lo que se llevó lleno y resta lo que devolvió vacío. No baja de cero:
  // la ficha puede tener menos envases que los que el cliente tenía de verdad.
  exchangeContainers: async (
    id: string,
    difference: Record<
      "sodaContainers" | "containers12L" | "containers20L",
      number
    >,
  ): Promise<void> => {
    const set = Object.fromEntries(
      Object.entries(difference).map(([field, quantity]) => [
        field,
        { $max: [0, { $add: [{ $ifNull: [`$${field}`, 0] }, quantity] }] },
      ]),
    );

    await ClientModel.updateOne({ _id: id }, [{ $set: set }], {
      updatePipeline: true,
    });
  },

  subtractContainers: async (
    id: string,
    campo: ContainerField,
    quantity: number,
    session?: ClientSession,
  ): Promise<SubtractionResult> => {
    const exists = await ClientModel.findById(id).session(session ?? null);

    if (!exists) {
      return { status: "NOT-FOUND" };
    }

    const client = await ClientModel.findOneAndUpdate(
      { _id: id, [campo]: { $gte: quantity } },
      { $inc: { [campo]: -quantity } },
      { returnDocument: "after", session },
    );

    if (!client) {
      return { status: "SIN-ENVASES" };
    }

    return { status: "ok", client };
  },
};

export { clientsServices };
export type { ContainerField, SubtractionResult };
