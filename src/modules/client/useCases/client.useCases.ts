
import {
  type Client,
  type ClientDocument,
} from "../models/client.model";
import { clientsServices } from "../services/client.service";
import { cloudinaryServices } from "../../../shared/services/cloudinary.service";

const CLIENTS_FOLDER = "clientes";

// La foto sólo se cambia por sus rutas propias: así nadie puede poner una
// dirección de imagen cualquiera (ni el publicId de otra imagen) al crear o
// editar un cliente.
function withoutPhotoFields<T extends Partial<Client>>(data: T): T {
  const copy = { ...data };

  delete copy.photoUrl;
  delete copy.photoPublicId;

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

const clientUseCases = {
  create: async (client: Client): Promise<ClientDocument> => {
    validateLocation(client);

    const existingClient = await clientsServices.findByName(
      client.name,
    );

    if (existingClient) {
      throw new Error("CLIENTE-ALREADY-EXISTS");
    }

    return await clientsServices.create(withoutPhotoFields(client));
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

    const updatedClient = await clientsServices.update(id, data);

    if (!updatedClient) {
      throw new Error("CLIENTE-NOT-FOUND");
    }

    return updatedClient;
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
