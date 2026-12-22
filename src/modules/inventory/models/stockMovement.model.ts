import { model, Schema, type HydratedDocument, type Types } from "mongoose";

const SKUS = [
  "LL-12",
  "LL-20",
  "LL-SODA",
  "VA-12",
  "VA-20",
  "VA-SODA",
  "DSP-NAT",
  "DSP-FRI",
] as const;

type SkuStock = (typeof SKUS)[number];

const MOVEMENT_TYPES = [
  "ingreso-lleno",
  "compra-envase",
  "llenado",
  "carga-camion",
  "venta-camion",
  "recepcion-vacio",
  "devolucion-lleno",
  "devolucion-vacio",
  "entrega-dispenser",
  "devolucion-dispenser",
  "baja",
  "ajuste",
  "compensatorio",
] as const;

type StockMovementType = (typeof MOVEMENT_TYPES)[number];

const STAGE_1_TYPES: readonly StockMovementType[] = [
  "ingreso-lleno",
  "compra-envase",
  "baja",
  "ajuste",
  "compensatorio",
];

const STAGE_2_TYPES: readonly StockMovementType[] = [
  "llenado",
  "recepcion-vacio",
  // Ampliación de Etapa 2: devolución de dispensers por cliente.
  // La gestión completa (entregas, modalidad, estados) es de la Etapa 6.
  "devolucion-dispenser",
];

const ENABLED_TYPES: readonly StockMovementType[] = [
  ...STAGE_1_TYPES,
  ...STAGE_2_TYPES,
];

const ADMIN_ONLY_TYPES: readonly StockMovementType[] = [
  "compra-envase",
  "baja",
  "ajuste",
  "compensatorio",
];

interface StockMovement {
  date: Date;
  type: StockMovementType;
  sku: SkuStock;
  quantity: number;
  origin: string;
  destination: string;
  reason?: string;
  userId: Types.ObjectId;
  deliveryId?: Types.ObjectId;
  externalReference?: string;
  requestId?: string;
  compensates?: Types.ObjectId;
}

const stockMovementSchema = new Schema<StockMovement>(
  {
    date: { type: Date, required: true, default: Date.now },
    type: { type: String, required: true, enum: MOVEMENT_TYPES },
    sku: { type: String, required: true, enum: SKUS },
    quantity: {
      type: Number,
      required: true,
      validate: {
        validator: (value: number) => Number.isInteger(value) && value !== 0,
        message: "La cantidad debe ser un entero distinto de cero",
      },
    },
    origin: { type: String, required: true, trim: true, maxlength: 100 },
    destination: { type: String, required: true, trim: true, maxlength: 100 },
    reason: { type: String, trim: true, maxlength: 500 },
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true },
    deliveryId: { type: Schema.Types.ObjectId, ref: "Delivery" },
    externalReference: { type: String, trim: true, maxlength: 100 },
    requestId: { type: String, trim: true, maxlength: 100 },
    compensates: { type: Schema.Types.ObjectId, ref: "StockMovement" },
  },
  { timestamps: true },
);

stockMovementSchema.index(
  { requestId: 1, sku: 1 },
  { unique: true, partialFilterExpression: { requestId: { $type: "string" } } },
);

stockMovementSchema.index(
  { deliveryId: 1, type: 1, externalReference: 1, sku: 1 },
  {
    unique: true,
    partialFilterExpression: {
      deliveryId: { $exists: true },
      externalReference: { $exists: true },
    },
  },
);

stockMovementSchema.index({ date: -1 });
stockMovementSchema.index({ sku: 1, date: -1 });
stockMovementSchema.index({ type: 1, date: -1 });

type StockMovementDocument = HydratedDocument<StockMovement>;

const StockMovementModel = model<StockMovement>(
  "StockMovement",
  stockMovementSchema,
);

export type { StockMovement, StockMovementDocument, SkuStock, StockMovementType };
export {
  StockMovementModel,
  SKUS,
  MOVEMENT_TYPES,
  STAGE_1_TYPES,
  STAGE_2_TYPES,
  ENABLED_TYPES,
  ADMIN_ONLY_TYPES,
};
