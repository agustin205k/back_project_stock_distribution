
import { Types } from "mongoose";
import {
  type Sale,
  type SoldProduct,
  type SaleDocument,
} from "../models/sale.model";
import { ProductModel } from "../../product/models/product.model";
import { clientsServices } from "../../client/services/client.service";
import { saleService } from "../services/sale.service";

interface RequestedProduct {
  productId: string;
  quantity: number;
}

interface CreateSaleData {
  clientId: string;
  employeeId: string;
  date: string;
  day: Sale["day"];
  type: Sale["type"];
  deliverySignature: string;
  status: Sale["status"];
  products: RequestedProduct[];
  paymentMethod?: Sale["paymentMethod"];
  initialPayment?: number;
  requestId?: string;
}

const validDays = [
  "Lunes",
  "Martes",
  "Miércoles",
  "Jueves",
  "Viernes",
  "Sábado",
  "Domingo",
];

const validTypes = ["Habitual", "Especial"];

const validStatuses = [
  "compro",
  "no-compro",
  "no-domicilio",
  "repasar",
];

const validPaymentMethods = [
  "efectivo",
  "transferencia",
  "fiado",
];

// Validaciones que comparten crear y actualizar.
function validateVisit(data: CreateSaleData): void {
  if (
    typeof data.date !== "string" ||
    !/^\d{4}-\d{2}-\d{2}$/.test(data.date)
  ) {
    throw new Error("FECHA-INVALIDA");
  }

  const verifiedDate = new Date(`${data.date}T00:00:00.000Z`);

  if (
    Number.isNaN(verifiedDate.getTime()) ||
    verifiedDate.toISOString().slice(0, 10) !== data.date
  ) {
    throw new Error("FECHA-INVALIDA");
  }

  if (!validDays.includes(data.day)) {
    throw new Error("DIA-INVALIDO");
  }

  if (!validTypes.includes(data.type)) {
    throw new Error("TIPO-VISITA-INVALIDO");
  }

  if (!validStatuses.includes(data.status)) {
    throw new Error("ESTADO-VISITA-INVALIDO");
  }

  if (
    typeof data.deliverySignature !== "string" ||
    data.deliverySignature.trim().length === 0
  ) {
    throw new Error("REPARTO-FIRMA-INVALIDA");
  }

  if (!Array.isArray(data.products)) {
    throw new Error("PRODUCTOS-INVALIDOS");
  }

  if (
    !Types.ObjectId.isValid(data.clientId) ||
    !Types.ObjectId.isValid(data.employeeId)
  ) {
    throw new Error("ID-INVALIDO");
  }
}

// La clave de idempotencia es opcional, pero si viene mal se rechaza.
function normalizeRequestId(value: unknown): string | undefined {
  if (value === undefined || value === null || value === "") {
    return undefined;
  }

  if (typeof value !== "string") {
    throw new Error("SOLICITUD-ID-INVALIDO");
  }

  const clean = value.trim();

  if (clean.length === 0 || clean.length > 100) {
    throw new Error("SOLICITUD-ID-INVALIDO");
  }

  return clean;
}

// Un reenvío trae los mismos datos. Los precios no se comparan: pueden haber
// cambiado entre un envío y otro sin que la venta sea distinta.
function isSameRequest(sale: Sale, data: CreateSaleData): boolean {
  const productsOf = (items: { productId: unknown; quantity: number }[]) =>
    items
      .map((item) => `${String(item?.productId)}:${item?.quantity}`)
      .sort()
      .join();

  const sameInitialPayment =
    sale.paymentMethod !== "fiado" ||
    sale.initialPayment === (data.initialPayment ?? 0);

  return (
    String(sale.clientId) === data.clientId &&
    sale.date === data.date &&
    sale.status === data.status &&
    (data.status !== "compro" || sale.paymentMethod === data.paymentMethod) &&
    sameInitialPayment &&
    productsOf(sale.products) === productsOf(data.products)
  );
}

function isDuplicateError(error: unknown): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    error.code === 11000
  );
}

// Arma los productos y calcula el total (sólo si el estado es "compro").
async function prepareProducts(
  data: CreateSaleData,
  client: Awaited<ReturnType<typeof clientsServices.getById>>,
): Promise<{ soldProducts: SoldProduct[]; total: number }> {
  const soldProducts: SoldProduct[] = [];
  let total = 0;

  if (data.status !== "compro") {
    if (data.products.length > 0) {
      throw new Error("VISITA-SIN-COMPRA-NO-PUEDE-TENER-PRODUCTOS");
    }

    return { soldProducts, total };
  }

  if (data.products.length === 0) {
    throw new Error("VENTA-SIN-PRODUCTOS");
  }

  for (const requested of data.products) {
    if (
      !requested ||
      typeof requested.productId !== "string" ||
      !Types.ObjectId.isValid(requested.productId) ||
      !Number.isInteger(requested.quantity) ||
      requested.quantity <= 0
    ) {
      throw new Error("PRODUCTO-DATOS-INVALIDOS");
    }

    const product = await ProductModel.findById(requested.productId);

    if (!product) {
      throw new Error("PRODUCTO-NOT-FOUND");
    }

    if (!product.active) {
      throw new Error("PRODUCTO-INACTIVO");
    }

    // Buscar si el cliente tiene un precio especial.

    const specialPrice = client?.specialPrices.get(
      product._id.toString(),
    );

    const unitPrice = specialPrice ?? product.price;
    const subtotal = unitPrice * requested.quantity;

    soldProducts.push({
      productId: product._id,
      name: product.name,
      quantity: requested.quantity,
      unitPrice,
      subtotal,
    });

    total += subtotal;
  }

  return { soldProducts, total };
}

// Valida y normaliza el medio de pago / pago inicial.
function preparePayment(data: CreateSaleData, total: number): number {
  if (data.status !== "compro") {
    return 0;
  }

  if (!data.paymentMethod) {
    throw new Error("MEDIO-PAGO-REQUERIDO");
  }

  if (!validPaymentMethods.includes(data.paymentMethod)) {
    throw new Error("MEDIO-PAGO-INVALIDO");
  }

  let initialPayment = data.initialPayment ?? 0;

  if (
    !Number.isFinite(initialPayment) ||
    initialPayment < 0 ||
    initialPayment > total
  ) {
    throw new Error("PAGO-INICIAL-INVALIDO");
  }

  // Efectivo y transferencia cancelan el total.

  if (
    data.paymentMethod === "efectivo" ||
    data.paymentMethod === "transferencia"
  ) {
    initialPayment = total;
  }

  return initialPayment;
}

const saleUseCases = {
  create: async (data: CreateSaleData): Promise<SaleDocument> => {
    // 1. Validar los datos generales de la visita.

    validateVisit(data);

    const signature = data.deliverySignature.trim();

    // 2. Comprobar que el cliente exista.

    const client = await clientsServices.getById(data.clientId);

    if (!client) {
      throw new Error("CLIENTE-NOT-FOUND");
    }

    // 3. Idempotencia: si este intento de guardado ya se procesó,
    //    se devuelve la venta creada en lugar de duplicarla.

    const requestId = normalizeRequestId(data.requestId);

    if (requestId) {
      const previousSale = await saleService.findBySolicitudId(requestId);

      if (previousSale) {
        if (String(previousSale.clientId) !== data.clientId) {
          throw new Error("SOLICITUD-ID-INVALIDO");
        }

        if (!isSameRequest(previousSale, data)) {
          throw new Error("SOLICITUD-ID-CONFLICTO");
        }

        return previousSale;
      }
    }

    // 4. Reglas sobre las visitas que ya existen en este reparto.

    const previousVisits = await saleService.findByReparto(
      data.clientId,
      data.date,
      signature,
    );

    // Si queda una visita sin comprar (repasar / no estaba / no compró),
    // hay que actualizarla en lugar de crear otra.
    if (previousVisits.some((visit) => visit.status !== "compro")) {
      throw new Error("VISITA-PENDIENTE-DE-ACTUALIZAR");
    }

    // 5. Preparar los productos y el pago.

    const { soldProducts, total } = await prepareProducts(
      data,
      client,
    );
    const initialPayment = preparePayment(data, total);

    // 6. Guardar la visita o venta en MongoDB.

    const newSale: Sale = {
      clientId: new Types.ObjectId(data.clientId),
      employeeId: new Types.ObjectId(data.employeeId),
      date: data.date,
      day: data.day,
      type: data.type,
      deliverySignature: signature,
      status: data.status,
      products: soldProducts,
      total,
      paymentMethod: data.status === "compro" ? data.paymentMethod : undefined,
      initialPayment,
      requestId,
    };

    try {
      return await saleService.create(newSale);
    } catch (error) {
      // Si dos envíos simultáneos cruzaron la guarda, se devuelve
      // la venta que ya quedó creada con la misma solicitud.
      if (requestId && isDuplicateError(error)) {
        const previousSale = await saleService.findBySolicitudId(requestId);

        if (previousSale) {
          if (!isSameRequest(previousSale, data)) {
            throw new Error("SOLICITUD-ID-CONFLICTO");
          }

          return previousSale;
        }
      }

      throw error;
    }
  },

  // Actualizar una visita que todavía no tiene compra registrada.
  // Las visitas con estado "compro" no se modifican: para eso se
  // registra una venta nueva en el mismo reparto.

  update: async (
    id: string,
    data: CreateSaleData,
  ): Promise<SaleDocument> => {
    if (!Types.ObjectId.isValid(id)) {
      throw new Error("ID-INVALIDO");
    }

    validateVisit(data);

    const existingSale = await saleService.getById(id);

    if (!existingSale) {
      throw new Error("VENTA-NOT-FOUND");
    }

    if (String(existingSale.clientId) !== data.clientId) {
      throw new Error("VENTA-CLIENTE-NO-COINCIDE");
    }

    if (existingSale.status === "compro") {
      throw new Error("VENTA-COMPRO-NO-EDITABLE");
    }

    const client = await clientsServices.getById(data.clientId);

    if (!client) {
      throw new Error("CLIENTE-NOT-FOUND");
    }

    const { soldProducts, total } = await prepareProducts(
      data,
      client,
    );
    const initialPayment = preparePayment(data, total);

    const updateData: Partial<Sale> = {
      employeeId: new Types.ObjectId(data.employeeId),
      status: data.status,
      products: soldProducts,
      total,
      initialPayment,
    };

    if (data.status === "compro") {
      updateData.paymentMethod = data.paymentMethod;
    }

    const updatedSale = await saleService.updatePending(
      id,
      updateData,
    );

    if (!updatedSale) {
      throw new Error("VENTA-COMPRO-NO-EDITABLE");
    }

    return updatedSale;
  },

  // Listar todas las visitas y ventas.

  list: async (): Promise<SaleDocument[]> => {
    return await saleService.list();
  },

  // Buscar el historial de visitas y ventas de un cliente.

  findByClient: async (
    clientId: string,
  ): Promise<SaleDocument[]> => {
    if (!Types.ObjectId.isValid(clientId)) {
      throw new Error("ID-INVALIDO");
    }

    const client = await clientsServices.getById(clientId);

    if (!client) {
      throw new Error("CLIENTE-NOT-FOUND");
    }

    return await saleService.findByCliente(clientId);
  },
};

export { saleUseCases };
export type { CreateSaleData };
