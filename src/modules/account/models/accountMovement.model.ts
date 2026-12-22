import { model, Schema, type HydratedDocument, type Types } from "mongoose";

// Tipos de movimiento de la cuenta del cliente. Coinciden con los tipos
// que ya usa el frontend en MovimientoCuenta (ventasStorage.ts).
const ACCOUNT_MOVEMENT_TYPES = ["deuda", "pago", "venta-cobrada"] as const;

type AccountMovementType = (typeof ACCOUNT_MOVEMENT_TYPES)[number];

// Medios de pago que admite un movimiento de cuenta. Un "deuda" no tiene
// medio propio: para ese tipo queda opcional.
const PAYMENT_METHODS = ["efectivo", "transferencia"] as const;

type AccountPaymentMethod = (typeof PAYMENT_METHODS)[number];

interface AccountMovement {
  // String (no ObjectId) para conservar la compatibilidad con los ids
  // numéricos legados de localStorage, igual que decide el frontend al
  // comparar con String(clienteId).
  clientId: string;
  // Fecha de negocio en formato YYYY-MM-DD (mismo formato que usa el
  // frontend para comparar con el día de hoy).
  date: string;
  type: AccountMovementType;
  amount: number;
  paymentMethod?: AccountPaymentMethod;
  // Alias al que se transfirió (sólo si se cobró por transferencia).
  transferAlias?: string;
  description: string;
  reference?: string;
  // Clave de idempotencia: índice único en MongoDB. Si se repite el
  // mismo intento, no se crea un movimiento duplicado.
  uniqueKey: string;
  userId: Types.ObjectId;
}

const accountMovementSchema = new Schema<AccountMovement>(
  {
    clientId: { type: String, required: true, trim: true, maxlength: 100 },
    date: {
      type: String,
      required: true,
      match: /^\d{4}-\d{2}-\d{2}$/,
    },
    type: { type: String, required: true, enum: ACCOUNT_MOVEMENT_TYPES },
    amount: {
      type: Number,
      required: true,
      validate: {
        validator: (value: number) => Number.isFinite(value) && value > 0,
        message: "El importe debe ser un número mayor que cero",
      },
    },
    paymentMethod: { type: String, enum: PAYMENT_METHODS },
    transferAlias: { type: String, trim: true, lowercase: true, maxlength: 60 },
    description: { type: String, required: true, trim: true, maxlength: 500 },
    reference: { type: String, trim: true, maxlength: 400 },
    uniqueKey: { type: String, required: true, trim: true, maxlength: 500 },
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true },
  },
  { timestamps: true },
);

// Idempotencia: una sola entrada por clave única. El filtro parcial hace
// que sólo aplique a documentos que tengan el campo como string.
accountMovementSchema.index(
  { uniqueKey: 1 },
  { unique: true, partialFilterExpression: { uniqueKey: { $type: "string" } } },
);

// Consultas: movimientos de un cliente por fecha y listado general.
accountMovementSchema.index({ clientId: 1, date: -1 });
accountMovementSchema.index({ date: -1 });

type AccountMovementDocument = HydratedDocument<AccountMovement>;

// El tercer argumento fija el nombre de la colección en MongoDB.
const AccountMovementModel = model<AccountMovement>(
  "AccountMovement",
  accountMovementSchema,
  "cuentamovimientos",
);

export type {
  AccountMovement,
  AccountMovementDocument,
  AccountMovementType,
  AccountPaymentMethod,
};
export { AccountMovementModel, ACCOUNT_MOVEMENT_TYPES, PAYMENT_METHODS };
