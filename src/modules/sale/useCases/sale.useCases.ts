
import { Types } from "mongoose";
import {
  type Sale,
  type SoldProduct,
  type SaleDocument,
} from "../models/sale.model";
import { ProductModel } from "../../product/models/product.model";
import { clientsServices } from "../../client/services/client.service";
import { saleService } from "../services/sale.service";
import { transferAliasService } from "../../transferAlias/services/transferAlias.service";
import {
  CONTAINER_FIELDS,
  containerOf,
  parseReturned,
  type ContainerCount,
} from "../helpers/containers.helpers";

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
  transferAlias?: string;
  returnedContainers?: Partial<ContainerCount>;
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

// Alias de la transferencia, o "" si la venta no se pagó así.
function aliasOf(data: CreateSaleData): string {
  if (data.status !== "compro" || data.paymentMethod !== "transferencia") {
    return "";
  }

  return typeof data.transferAlias === "string"
    ? data.transferAlias.trim().toLowerCase()
    : "";
}

// Es opcional: puede que todavía no haya ningún alias agendado.
async function prepareAlias(data: CreateSaleData): Promise<string | undefined> {
  const alias = aliasOf(data);

  if (!alias) return undefined;

  if (!(await transferAliasService.findByAlias(alias))) {
    throw new Error("ALIAS-INVALIDO");
  }

  return alias;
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
    (sale.transferAlias ?? "") === aliasOf(data) &&
    CONTAINER_FIELDS.every(
      (field) =>
        (sale.returnedContainers?.[field] ?? 0) ===
        (data.status === "compro" ? (data.returnedContainers?.[field] ?? 0) : 0),
    ) &&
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
): Promise<{
  soldProducts: SoldProduct[];
  total: number;
  taken: ContainerCount;
}> {
  const soldProducts: SoldProduct[] = [];
  // Envases llenos que se lleva el cliente.
  const taken: ContainerCount = {
    sodaContainers: 0,
    containers12L: 0,
    containers20L: 0,
  };
  let total = 0;

  if (data.status !== "compro") {
    if (data.products.length > 0) {
      throw new Error("VISITA-SIN-COMPRA-NO-PUEDE-TENER-PRODUCTOS");
    }

    return { soldProducts, total, taken };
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

    const container = containerOf(product);

    if (container) taken[container] += requested.quantity;

    total += subtotal;
  }

  return { soldProducts, total, taken };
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

// Al cerrar una compra actualiza los envases que tiene el cliente. Si no se
// informaron los devueltos no se toca la ficha.
async function exchangeContainers(
  clientId: string,
  taken: ContainerCount,
  returned: ContainerCount | undefined,
): Promise<void> {
  if (!returned) return;

  await clientsServices.exchangeContainers(clientId, {
    sodaContainers: taken.sodaContainers - returned.sodaContainers,
    containers12L: taken.containers12L - returned.containers12L,
    containers20L: taken.containers20L - returned.containers20L,
  });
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

    const { soldProducts, total, taken } = await prepareProducts(
      data,
      client,
    );
    const initialPayment = preparePayment(data, total);
    const isPurchase = data.status === "compro";
    const transferAlias = await prepareAlias(data);
    const returnedContainers = isPurchase
      ? parseReturned(data.returnedContainers)
      : undefined;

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
      transferAlias,
      returnedContainers,
    };

    try {
      if (!isPurchase) return await saleService.create(newSale);

      return await saleService.inTransaction(async () => {
        const receiptNumber = await saleService.nextReceiptNumber();
        const sale = await saleService.create({ ...newSale, receiptNumber });
        await exchangeContainers(data.clientId, taken, returnedContainers);

        return sale;
      });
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
      // La compra se guardó pero la respuesta no llegó: es el mismo envío.
      if (isSameRequest(existingSale, data)) return existingSale;

      throw new Error("VENTA-COMPRO-NO-EDITABLE");
    }

    const client = await clientsServices.getById(data.clientId);

    if (!client) {
      throw new Error("CLIENTE-NOT-FOUND");
    }

    const { soldProducts, total, taken } = await prepareProducts(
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

    const save = async (changes: Partial<Sale>): Promise<SaleDocument> => {
      const updatedSale = await saleService.updatePending(id, changes);

      if (!updatedSale) {
        throw new Error("VENTA-COMPRO-NO-EDITABLE");
      }

      return updatedSale;
    };

    if (data.status !== "compro") return await save(updateData);

    const transferAlias = await prepareAlias(data);
    const returnedContainers = parseReturned(data.returnedContainers);

    return await saleService.inTransaction(async () => {
      const sale = await save({
        ...updateData,
        paymentMethod: data.paymentMethod,
        ...(transferAlias ? { transferAlias } : {}),
        ...(returnedContainers ? { returnedContainers } : {}),
        receiptNumber: await saleService.nextReceiptNumber(),
      });
      await exchangeContainers(data.clientId, taken, returnedContainers);

      return sale;
    });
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
