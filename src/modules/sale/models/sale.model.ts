import { model, Schema, Types, type HydratedDocument } from "mongoose";
import type { ContainerCount } from "../helpers/containers.helpers";

type Day =
  | "Lunes"
  | "Martes"
  | "Miércoles"
  | "Jueves"
  | "Viernes"
  | "Sábado"
  | "Domingo";

type VisitType = "Habitual" | "Especial";

type VisitStatus = "compro" | "no-compro" | "no-domicilio" | "repasar";

type PaymentMethod = "efectivo" | "transferencia" | "fiado";

interface SoldProduct {
  productId: Types.ObjectId;
  name: string;
  quantity: number;
  unitPrice: number;
  subtotal: number;
}

interface Sale {
  clientId: Types.ObjectId;
  employeeId: Types.ObjectId;
  date: string;
  day: Day;
  type: VisitType;
  deliverySignature: string;
  status: VisitStatus;
  products: SoldProduct[];
  total: number;
  paymentMethod?: PaymentMethod;
  initialPayment: number;
  debtReference?: string;
  requestId?: string;
  // Alias al que se transfirió (sólo si se pagó por transferencia).
  transferAlias?: string;
  // Envases vacíos que devolvió el cliente en esta compra.
  returnedContainers?: ContainerCount;
  // Número de boleta. Las ventas anteriores a este campo no lo tienen.
  receiptNumber?: number;
}

const soldProductSchema = new Schema<SoldProduct>(
  {
    productId: {
      type: Schema.Types.ObjectId,
      ref: "Product",
      required: true,
    },
    name: {
      type: String,
      required: true,
      trim: true,
    },
    quantity: {
      type: Number,
      required: true,
      min: 1,
      validate: Number.isInteger,
    },
    unitPrice: {
      type: Number,
      required: true,
      min: 0,
    },
    subtotal: {
      type: Number,
      required: true,
      min: 0,
    },
  },
  { _id: false },
);

const saleSchema = new Schema<Sale>(
  {
    clientId: {
      type: Schema.Types.ObjectId,
      ref: "Client",
      required: true,
    },
    employeeId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    date: {
      type: String,
      required: true,
    },
    day: {
      type: String,
      enum: [
        "Lunes",
        "Martes",
        "Miércoles",
        "Jueves",
        "Viernes",
        "Sábado",
        "Domingo",
      ],
      required: true,
    },
    type: {
      type: String,
      enum: ["Habitual", "Especial"],
      required: true,
    },
    deliverySignature: {
      type: String,
      required: true,
      trim: true,
      minlength: 1,
    },
    status: {
      type: String,
      enum: ["compro", "no-compro", "no-domicilio", "repasar"],
      required: true,
    },
    products: {
      type: [soldProductSchema],
      default: [],
    },
    total: {
      type: Number,
      required: true,
      min: 0,
      default: 0,
    },
    paymentMethod: {
      type: String,
      enum: ["efectivo", "transferencia", "fiado"],
    },
    initialPayment: {
      type: Number,
      min: 0,
      default: 0,
    },
    debtReference: {
      type: String,
    },
    transferAlias: { type: String, trim: true, maxlength: 60 },
    returnedContainers: {
      type: new Schema<ContainerCount>(
        {
          sodaContainers: { type: Number, min: 0, default: 0 },
          containers12L: { type: Number, min: 0, default: 0 },
          containers20L: { type: Number, min: 0, default: 0 },
        },
        { _id: false },
      ),
    },
    receiptNumber: { type: Number, min: 1 },
    // Clave de idempotencia: el frontend la genera por intento de guardado.
    // Si se reenvía la misma solicitud, se devuelve la venta ya creada.
    requestId: {
      type: String,
      trim: true,
      minlength: 1,
      maxlength: 100,
    },
  },
  { timestamps: true },
);

// Un cliente puede tener más de una visita en el mismo reparto
// (corrección de una visita pendiente o una compra adicional).
// La unicidad ya no la garantiza el índice: la controla el caso de uso.
saleSchema.index({ clientId: 1, date: 1, deliverySignature: 1 });

// Evita que el mismo intento de guardado cree dos ventas.
saleSchema.index({ requestId: 1 }, { unique: true, sparse: true });

// Dos ventas nunca comparten número de boleta.
saleSchema.index({ receiptNumber: 1 }, { unique: true, sparse: true });

type SaleDocument = HydratedDocument<Sale>;

const SaleModel = model<Sale>("Sale", saleSchema);

export type {
  Sale,
  SaleDocument,
  SoldProduct,
  Day,
  VisitType,
  VisitStatus,
  PaymentMethod,
};

export { SaleModel };
