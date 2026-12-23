import { model, Schema, type HydratedDocument, type Types } from "mongoose";

const DELIVERY_DAYS = [
  "Lunes",
  "Martes",
  "Miércoles",
  "Jueves",
  "Viernes",
  "Sábado",
  "Domingo",
] as const;

const DELIVERY_STAGES = [
  "salida",
  "visitas",
  "llegada",
  "reporte",
  "finalizado",
] as const;

const DELIVERY_STATUSES = ["active", "finalizado"] as const;

type DeliveryDay = (typeof DELIVERY_DAYS)[number];
type DeliveryStage = (typeof DELIVERY_STAGES)[number];
type DeliveryStatus = (typeof DELIVERY_STATUSES)[number];

interface DeliveryItem {
  productId: string;
  name: string;
  price: number;
  outgoing: number;
  returnedFull: number;
  returnedEmpty: number;
}

interface ClosingItem extends DeliveryItem {
  sold?: number;
  registeredSold?: number;
  soldByReturn?: number;
  difference?: number;
  amount?: number;
}

interface PaymentMethodTotals {
  efectivo: number;
  transferencia: number;
  fiado: number;
  noMethod: number;
  collectedToday: number;
  toCollect: number;
  grandTotal: number;
  debtCollected?: number;
}

interface DeliveryClosing {
  items: ClosingItem[];
  saleTotal: number;
  paymentMethodTotals: PaymentMethodTotals;
  hasDifferences: boolean;
  differenceReason: string;
  differenceDetail: string;
  finishedAt: Date;
}

interface Delivery {
  uniqueKey: string;
  status: DeliveryStatus;
  stage: DeliveryStage;
  date: string;
  day: DeliveryDay;
  items: DeliveryItem[];
  closing?: DeliveryClosing;
  revision: number;
  userId: Types.ObjectId;
  employee: string;
}

const integer = {
  type: Number,
  required: true,
  min: 0,
  validate: {
    validator: (value: number) => Number.isInteger(value),
    message: "La cantidad debe ser un número entero",
  },
};

const deliveryItemSchema = new Schema<DeliveryItem>(
  {
    productId: { type: String, required: true, trim: true, maxlength: 100 },
    name: { type: String, required: true, trim: true, maxlength: 200 },
    price: { type: Number, required: true, min: 0 },
    outgoing: integer,
    returnedFull: integer,
    returnedEmpty: integer,
  },
  { _id: false },
);

const closingItemSchema = new Schema<ClosingItem>(
  {
    productId: { type: String, required: true, trim: true, maxlength: 100 },
    name: { type: String, required: true, trim: true, maxlength: 200 },
    price: { type: Number, required: true, min: 0 },
    outgoing: integer,
    returnedFull: integer,
    returnedEmpty: integer,
    sold: { type: Number },
    registeredSold: { type: Number },
    soldByReturn: { type: Number },
    difference: { type: Number },
    amount: { type: Number },
  },
  { _id: false },
);

const paymentMethodTotalsSchema = new Schema<PaymentMethodTotals>(
  {
    efectivo: { type: Number, required: true },
    transferencia: { type: Number, required: true },
    fiado: { type: Number, required: true },
    noMethod: { type: Number, required: true },
    collectedToday: { type: Number, required: true },
    toCollect: { type: Number, required: true },
    grandTotal: { type: Number, required: true },
    debtCollected: { type: Number, default: 0 },
  },
  { _id: false },
);

const closingSchema = new Schema<DeliveryClosing>(
  {
    items: { type: [closingItemSchema], required: true },
    saleTotal: { type: Number, required: true },
    paymentMethodTotals: { type: paymentMethodTotalsSchema, required: true },
    hasDifferences: { type: Boolean, required: true },
    differenceReason: { type: String, default: "", maxlength: 200 },
    differenceDetail: { type: String, default: "", maxlength: 1000 },
    finishedAt: { type: Date, required: true },
  },
  { _id: false },
);

const deliverySchema = new Schema<Delivery>(
  {
    uniqueKey: { type: String, required: true, trim: true, maxlength: 500 },
    status: { type: String, required: true, enum: DELIVERY_STATUSES },
    stage: { type: String, required: true, enum: DELIVERY_STAGES },
    date: {
      type: String,
      required: true,
      match: /^\d{4}-\d{2}-\d{2}$/,
    },
    day: { type: String, required: true, enum: DELIVERY_DAYS },
    items: { type: [deliveryItemSchema], required: true },
    closing: { type: closingSchema },
    revision: { type: Number, required: true, default: 0 },
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true },
    employee: { type: String, required: true, trim: true, maxlength: 200 },
  },
  { timestamps: true },
);

deliverySchema.index({ uniqueKey: 1 }, { unique: true });

deliverySchema.index(
  { status: 1 },
  { unique: true, partialFilterExpression: { status: "active" } },
);

deliverySchema.index({ status: 1, date: -1 });

type DeliveryDocument = HydratedDocument<Delivery>;

const DeliveryModel = model<Delivery>("Delivery", deliverySchema, "repartos");

export type {
  Delivery,
  DeliveryDocument,
  DeliveryItem,
  ClosingItem,
  PaymentMethodTotals,
  DeliveryClosing,
  DeliveryDay,
  DeliveryStage,
  DeliveryStatus,
};
export { DeliveryModel, DELIVERY_DAYS, DELIVERY_STAGES, DELIVERY_STATUSES };
