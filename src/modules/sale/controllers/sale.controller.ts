
import type { Request, Response } from "express";
import { saleUseCases } from "../useCases/sale.useCases";

// Errores de negocio: código interno -> respuesta HTTP.
const saleErrors: Record<string, { status: number; message: string }> = {
  "ID-INVALIDO": {
    status: 400,
    message: "El ID del cliente o empleado no es válido",
  },
  "CLIENTE-NOT-FOUND": {
    status: 404,
    message: "El cliente no existe",
  },
  "PRODUCTO-NOT-FOUND": {
    status: 404,
    message: "Uno de los productos no existe",
  },
  "PRODUCTO-INACTIVO": {
    status: 400,
    message: "No se puede vender un producto inactivo",
  },
  "VENTA-SIN-PRODUCTOS": {
    status: 400,
    message: "La venta debe tener al menos un producto",
  },
  "PRODUCTO-DATOS-INVALIDOS": {
    status: 400,
    message: "Los datos del producto no son válidos",
  },
  "VISITA-SIN-COMPRA-NO-PUEDE-TENER-PRODUCTOS": {
    status: 400,
    message: "Una visita sin compra no puede tener productos",
  },
  "MEDIO-PAGO-REQUERIDO": {
    status: 400,
    message: "Tenés que indicar el medio de pago",
  },
  "MEDIO-PAGO-INVALIDO": {
    status: 400,
    message: "El medio de pago no es válido",
  },
  "ALIAS-INVALIDO": {
    status: 400,
    message: "Ese alias no está agendado",
  },
  "ENVASES-DEVUELTOS-INVALIDOS": {
    status: 400,
    message: "La cantidad de envases devueltos no es válida",
  },
  "PAGO-INICIAL-INVALIDO": {
    status: 400,
    message: "El pago inicial no es válido",
  },
  "FECHA-INVALIDA": {
    status: 400,
    message: "La fecha no es válida",
  },
  "DIA-INVALIDO": {
    status: 400,
    message: "El día de reparto no es válido",
  },
  "TIPO-VISITA-INVALIDO": {
    status: 400,
    message: "El tipo de visita no es válido",
  },
  "ESTADO-VISITA-INVALIDO": {
    status: 400,
    message: "El estado de la visita no es válido",
  },
  "REPARTO-FIRMA-INVALIDA": {
    status: 400,
    message: "La firma del reparto es obligatoria",
  },
  "PRODUCTOS-INVALIDOS": {
    status: 400,
    message: "La lista de productos no es válida",
  },
  "SOLICITUD-ID-INVALIDO": {
    status: 400,
    message: "La clave de idempotencia no es válida",
  },
  "SOLICITUD-ID-CONFLICTO": {
    status: 409,
    message:
      "Esta venta ya se había guardado con otros datos. Revisá la cuenta corriente del cliente antes de cargarla de nuevo.",
  },
  "VISITA-PENDIENTE-DE-ACTUALIZAR": {
    status: 409,
    message:
      "Este cliente ya tiene una visita sin comprar en este reparto. Actualizá esa visita.",
  },
  "VENTA-NOT-FOUND": {
    status: 404,
    message: "La visita no existe",
  },
  "VENTA-CLIENTE-NO-COINCIDE": {
    status: 400,
    message: "La visita pertenece a otro cliente",
  },
  "VENTA-COMPRO-NO-EDITABLE": {
    status: 400,
    message:
      "No se puede modificar una visita con compra cerrada. Registrá una venta nueva.",
  },
};

// Todas las respuestas de error incluyen `codigo` para que el
// frontend pueda mostrar un mensaje preciso y reaccionar ante él.
function respondSaleError(error: unknown, res: Response): void {
  // MongoDB devuelve el código 11000 cuando se repite un índice único.
  if (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    error.code === 11000
  ) {
    res.status(409).json({
      message:
        "Este cliente ya tiene una visita registrada en este reparto",
      code: "VENTA-DUPLICADA",
    });
    return;
  }

  if (error instanceof Error) {
    const response = saleErrors[error.message];

    if (response) {
      res.status(response.status).json({
        message: response.message,
        code: error.message,
      });
      return;
    }

    // Errores de validación o conversión de datos de Mongoose.
    if (
      error.name === "ValidationError" ||
      error.name === "CastError"
    ) {
      res.status(400).json({
        message: "Los datos enviados no son válidos",
        code: "DATOS-INVALIDOS",
      });
      return;
    }
  }

  res.status(500).json({
    message: "Error al registrar la visita o venta",
    code: "ERROR-SERVIDOR",
  });
}

const saleController = {
  create: async (req: Request, res: Response): Promise<void> => {
    try {
      const employeeId = res.locals.user.id;

      const sale = await saleUseCases.create({
        ...req.body,
        employeeId,
      });

      res.status(201).json({
        message: "Visita registrada con éxito",
        sale,
      });
    } catch (error) {
      respondSaleError(error, res);
    }
  },

  // Actualizar una visita que todavía no tiene compra registrada.
  update: async (req: Request, res: Response): Promise<void> => {
    try {
      const id = req.params.id;

      if (typeof id !== "string") {
        res.status(400).json({
          message: "El ID de la visita no es válido",
          code: "ID-INVALIDO",
        });
        return;
      }

      const employeeId = res.locals.user.id;

      const sale = await saleUseCases.update(id, {
        ...req.body,
        employeeId,
      });

      res.status(200).json({
        message: "Visita actualizada con éxito",
        sale,
      });
    } catch (error) {
      respondSaleError(error, res);
    }
  },

  // Listar todas las visitas y ventas.
  list: async (_req: Request, res: Response): Promise<void> => {
    try {
      const sales = await saleUseCases.list();

      res.status(200).json({
        message: "Visitas y ventas obtenidas correctamente",
        quantity: sales.length,
        sales,
      });
    } catch {
      res.status(500).json({
        message: "Error al obtener las visitas y ventas",
        code: "ERROR-SERVIDOR",
      });
    }
  },

  // Consultar el historial de un cliente.
  findByClient: async (req: Request, res: Response): Promise<void> => {
    try {
      const clientId = req.params.clientId;

      if (typeof clientId !== "string") {
        res.status(400).json({
          message: "El ID del cliente no es válido",
          code: "ID-INVALIDO",
        });
        return;
      }

      const sales = await saleUseCases.findByClient(clientId);

      res.status(200).json({
        message: "Historial del cliente obtenido correctamente",
        quantity: sales.length,
        sales,
      });
    } catch (error) {
      if (error instanceof Error) {
        if (error.message === "ID-INVALIDO") {
          res.status(400).json({
            message: "El ID del cliente no es válido",
            code: "ID-INVALIDO",
          });
          return;
        }

        if (error.message === "CLIENTE-NOT-FOUND") {
          res.status(404).json({
            message: "El cliente no existe",
            code: "CLIENTE-NOT-FOUND",
          });
          return;
        }
      }

      res.status(500).json({
        message: "Error al obtener el historial del cliente",
        code: "ERROR-SERVIDOR",
      });
    }
  },
};

export { saleController };
