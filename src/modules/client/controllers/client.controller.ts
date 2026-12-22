
import type { Request, Response } from "express";
import { clientUseCases } from "../useCases/client.useCases";

const clientController = {
  create: async (req: Request, res: Response): Promise<void> => {
    try {
      const client = await clientUseCases.create(
        req.body,
        (res.locals.user as { id: string }).id,
      );

      res.status(201).json({
        message: "Cliente creado con éxito",
        client,
      });
    } catch (error) {
      if (error instanceof Error) {
        if (error.message === "CLIENTE-ALREADY-EXISTS") {
          res.status(409).json({
            message: "Ya existe un cliente con ese nombre",
          });
          return;
        }

        if (error.message === "UBICACION-INCOMPLETA") {
          res.status(400).json({
            message: "La ubicación necesita latitud y longitud",
          });
          return;
        }

        if (error.name === "ValidationError") {
          res.status(400).json({
            message: "Los datos del cliente no son válidos",
          });
          return;
        }
      }

      res.status(500).json({
        message: "Error al crear el cliente",
      });
    }
  },

  findById: async (req: Request, res: Response): Promise<void> => {
    try {
      const id = String(req.params.id);
      const client = await clientUseCases.findById(id);

      res.status(200).json(client);
    } catch (error) {
      if (error instanceof Error) {
        if (error.message === "CLIENTE-NOT-FOUND") {
          res.status(404).json({
            message: "Cliente no encontrado",
          });
          return;
        }

        if (error.name === "CastError") {
          res.status(400).json({
            message: "ID de cliente inválido",
          });
          return;
        }
      }

      res.status(500).json({
        message: "Error al obtener el cliente",
      });
    }
  },

  list: async (_req: Request, res: Response): Promise<void> => {
    try {
      const clients = await clientUseCases.list();

      res.status(200).json(clients);
    } catch {
      res.status(500).json({
        message: "Error al obtener los clientes",
      });
    }
  },

  update: async (req: Request, res: Response): Promise<void> => {
    try {
      const id = String(req.params.id);

      const client = await clientUseCases.update(
        id,
        req.body,
        (res.locals.user as { id: string }).id,
      );

      res.status(200).json({
        message: "Cliente actualizado con éxito",
        client,
      });
    } catch (error) {
      if (error instanceof Error) {
        if (error.message === "CLIENTE-NOT-FOUND") {
          res.status(404).json({
            message: "Cliente no encontrado",
          });
          return;
        }

        if (error.message === "UBICACION-INCOMPLETA") {
          res.status(400).json({
            message: "La ubicación necesita latitud y longitud",
          });
          return;
        }

        if (error.message === "CLIENTE-ALREADY-EXISTS") {
          res.status(409).json({
            message: "Ya existe un cliente con ese nombre",
          });
          return;
        }

        if (
          error.name === "CastError" ||
          error.name === "ValidationError"
        ) {
          res.status(400).json({
            message: "Los datos del cliente no son válidos",
          });
          return;
        }
      }

      res.status(500).json({
        message: "Error al actualizar el cliente",
      });
    }
  },

  // PUT /clientes/:id/foto — sube o reemplaza la foto de la casa.
  changePhoto: async (req: Request, res: Response): Promise<void> => {
    try {
      const id = String(req.params.id);

      if (!req.file) {
        res.status(400).json({
          message: "Falta la imagen de la casa",
        });
        return;
      }

      const client = await clientUseCases.changePhoto(id, req.file.buffer);

      res.status(200).json({
        message: "Foto guardada con éxito",
        client,
      });
    } catch (error) {
      if (error instanceof Error) {
        if (error.message === "CLIENTE-NOT-FOUND") {
          res.status(404).json({
            message: "Cliente no encontrado",
          });
          return;
        }

        if (error.name === "CastError") {
          res.status(400).json({
            message: "ID de cliente inválido",
          });
          return;
        }

        if (error.message.startsWith("CLOUDINARY-")) {
          res.status(502).json({
            message: "No se pudo guardar la imagen. Probá de nuevo.",
          });
          return;
        }
      }

      res.status(500).json({
        message: "Error al guardar la foto",
      });
    }
  },

  // DELETE /clientes/:id/foto — quita la foto de la casa.
  removePhoto: async (req: Request, res: Response): Promise<void> => {
    try {
      const id = String(req.params.id);
      const client = await clientUseCases.removePhoto(id);

      res.status(200).json({
        message: "Foto eliminada con éxito",
        client,
      });
    } catch (error) {
      if (error instanceof Error) {
        if (error.message === "CLIENTE-NOT-FOUND") {
          res.status(404).json({
            message: "Cliente no encontrado",
          });
          return;
        }

        if (error.name === "CastError") {
          res.status(400).json({
            message: "ID de cliente inválido",
          });
          return;
        }
      }

      res.status(500).json({
        message: "Error al eliminar la foto",
      });
    }
  },

  remove: async (req: Request, res: Response): Promise<void> => {
    try {
      const id = String(req.params.id);
      const client = await clientUseCases.remove(id);

      res.status(200).json({
        message: "Cliente eliminado con éxito",
        client,
      });
    } catch (error) {
      if (error instanceof Error) {
        if (error.message === "CLIENTE-NOT-FOUND") {
          res.status(404).json({
            message: "Cliente no encontrado",
          });
          return;
        }

        if (error.name === "CastError") {
          res.status(400).json({
            message: "ID de cliente inválido",
          });
          return;
        }
      }

      res.status(500).json({
        message: "Error al eliminar el cliente",
      });
    }
  },
};

export { clientController };
