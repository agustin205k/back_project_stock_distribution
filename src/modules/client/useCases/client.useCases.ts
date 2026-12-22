
import {
  type Client,
  type ClientDocument,
} from "../models/client.model";
import { clientsServices } from "../services/client.service";
import { Types, type ClientSession } from "mongoose";
import { stockMovementServices } from "../../inventory/services/stockMovement.service";
import { stockBalanceServices } from "../../inventory/services/stockBalance.service";
import type { SkuStock } from "../../inventory/models/stockMovement.model";
import { withTransaction } from "../../../shared/utils/withTransaction";
import { cloudinaryServices } from "../../../shared/services/cloudinary.service";

const CLIENTS_FOLDER = "clientes";

// La foto sólo se cambia por sus rutas propias: así nadie puede poner una
// dirección de imagen cualquiera (ni el publicId de otra imagen) al crear o
// editar un cliente.
function withoutPhotoFields<T extends Partial<Client>>(data: T): T {
  const copy = { ...data };

  delete copy.photoUrl;
  delete copy.photoPublicId;

  // Tampoco se aceptan operadores de MongoDB ("$set") ni rutas ("a.b").
  for (const key of Object.keys(copy)) {
    if (key.startsWith("$") || key.includes(".")) {
      delete copy[key as keyof T];
    }
  }

  return copy;
}

function warnIfDeleteFails(error: unknown): void {
  console.error("No se pudo eliminar la imagen de Cloudinary:", error);
}

// La ubicación se guarda completa (latitud y longitud) o se borra completa.
// Si el pedido no menciona ni lat ni lng, no se toca.
function validateLocation(data: Partial<Client>): void {
  if (!("lat" in data) && !("lng" in data)) return;

  const hasLat = data.lat !== undefined && data.lat !== null;
  const hasLng = data.lng !== undefined && data.lng !== null;

  if (hasLat !== hasLng) {
    throw new Error("UBICACION-INCOMPLETA");
  }
}

// Envases y dispensers que se le cargan al cliente y el stock al que van
// (los que se entregan vienen vacíos).
const EMPTY_SKU_OF_CONTAINER = {
  containers12L: "VA-12",
  containers20L: "VA-20",
  sodaContainers: "VA-SODA",
  naturalDispenser: "DSP-NAT",
} as const satisfies Record<string, SkuStock>;

type ContainerCounts = Partial<
  Record<keyof typeof EMPTY_SKU_OF_CONTAINER, number>
>;

// Suma al stock de vacíos los envases que se cargaron de más en el cliente.
// Si la cantidad baja no se resta nada: devolver envases es otro movimiento.
async function addContainersToEmptyStock(
  clientId: string,
  clientName: string,
  previous: ContainerCounts,
  next: ContainerCounts,
  userId: string,
  session: ClientSession,
): Promise<void> {
  for (const field of Object.keys(
    EMPTY_SKU_OF_CONTAINER,
  ) as (keyof typeof EMPTY_SKU_OF_CONTAINER)[]) {
    const delta = (Number(next[field]) || 0) - (Number(previous[field]) || 0);

    if (delta <= 0) continue;

    const sku = EMPTY_SKU_OF_CONTAINER[field];

    await stockBalanceServices.getOrCreate(session);

    await stockMovementServices.create(
      {
        date: new Date(),
        type: "ajuste",
        sku,
        quantity: delta,
        origin: `cliente:${clientId}`,
        destination: "deposito",
        reason: `Envases cargados al cliente ${clientName}`,
        userId: new Types.ObjectId(userId),
      },
      session,
    );

    await stockBalanceServices.applyDelta(sku, delta, session);
  }
}

const clientUseCases = {
  create: async (client: Client, userId: string): Promise<ClientDocument> => {
    validateLocation(client);

    const existingClient = await clientsServices.findByName(
      client.name,
    );

    if (existingClient) {
      throw new Error("CLIENTE-ALREADY-EXISTS");
    }

    return await withTransaction(async (session) => {
      const created = await clientsServices.create(
        withoutPhotoFields(client),
        session,
      );

      await addContainersToEmptyStock(
        String(created._id),
        created.name,
        {},
        created,
        userId,
        session,
      );

      return created;
    });
  },

  findById: async (id: string): Promise<ClientDocument> => {
    const foundClient = await clientsServices.getById(id);

    if (!foundClient) {
      throw new Error("CLIENTE-NOT-FOUND");
    }

    return foundClient;
  },

  list: async (): Promise<ClientDocument[]> => {
    return await clientsServices.list();
  },

  update: async (
    id: string,
    data: Partial<Client>,
    userId: string,
  ): Promise<ClientDocument> => {
    data = withoutPhotoFields(data);

    validateLocation(data);

    const foundClient = await clientsServices.getById(id);

    if (!foundClient) {
      throw new Error("CLIENTE-NOT-FOUND");
    }

    if (data.name) {
      const clientWithSameName = await clientsServices.findByName(
        data.name,
      );

      if (
        clientWithSameName &&
        clientWithSameName._id.toString() !== id
      ) {
        throw new Error("CLIENTE-ALREADY-EXISTS");
      }
    }

    const previousContainers: Required<ContainerCounts> = {
      containers12L: foundClient.containers12L,
      containers20L: foundClient.containers20L,
      sodaContainers: foundClient.sodaContainers,
      naturalDispenser: foundClient.naturalDispenser,
    };

    return await withTransaction(async (session) => {
      const updatedClient = await clientsServices.update(id, data, session);

      if (!updatedClient) {
        throw new Error("CLIENTE-NOT-FOUND");
      }

      await addContainersToEmptyStock(
        id,
        updatedClient.name,
        previousContainers,
        updatedClient,
        userId,
        session,
      );

      return updatedClient;
    });
  },

  // Sube (o reemplaza) la foto de la casa. Primero se sube la nueva: si algo
  // falla, la anterior se conserva.
  changePhoto: async (id: string, buffer: Buffer): Promise<ClientDocument> => {
    const client = await clientsServices.getByIdWithPhoto(id);

    if (!client) {
      throw new Error("CLIENTE-NOT-FOUND");
    }

    const previous = client.photoPublicId;
    const upload = await cloudinaryServices.uploadImage(
      buffer,
      CLIENTS_FOLDER,
    );

    let updated: ClientDocument | null;

    try {
      updated = await clientsServices.update(id, {
        photoUrl: upload.secureUrl,
        photoPublicId: upload.publicId,
      });
    } catch (error) {
      // No dejamos la imagen nueva huérfana en Cloudinary.
      await cloudinaryServices
        .removeImage(upload.publicId)
        .catch(warnIfDeleteFails);
      throw error;
    }

    if (!updated) {
      await cloudinaryServices
        .removeImage(upload.publicId)
        .catch(warnIfDeleteFails);
      throw new Error("CLIENTE-NOT-FOUND");
    }

    if (previous) {
      await cloudinaryServices
        .removeImage(previous)
        .catch(warnIfDeleteFails);
    }

    return updated;
  },

  removePhoto: async (id: string): Promise<ClientDocument> => {
    const client = await clientsServices.getByIdWithPhoto(id);

    if (!client) {
      throw new Error("CLIENTE-NOT-FOUND");
    }

    const previous = client.photoPublicId;

    const updated = await clientsServices.update(id, {
      photoUrl: null,
      photoPublicId: null,
    });

    if (!updated) {
      throw new Error("CLIENTE-NOT-FOUND");
    }

    if (previous) {
      await cloudinaryServices
        .removeImage(previous)
        .catch(warnIfDeleteFails);
    }

    return updated;
  },

  remove: async (id: string): Promise<ClientDocument> => {
    const foundClient = await clientsServices.getByIdWithPhoto(id);

    if (!foundClient) {
      throw new Error("CLIENTE-NOT-FOUND");
    }

    const publicId = foundClient.photoPublicId;
    const deletedClient = await clientsServices.deleteById(id);

    if (!deletedClient) {
      throw new Error("CLIENTE-NOT-FOUND");
    }

    // Primero el cliente: si Cloudinary falla, sólo queda una imagen suelta.
    if (publicId) {
      await cloudinaryServices
        .removeImage(publicId)
        .catch(warnIfDeleteFails);
    }

    return deletedClient;
  },
};

export { clientUseCases };
