import { model, Schema, type HydratedDocument, type Types } from "mongoose";

const ACCOUNT_MOVEMENT_TYPES = ["deuda", "pago", "venta-cobrada"] as const;

type AccountMovementType = (typeof ACCOUNT_MOVEMENT_TYPES)[number];

const PAYMENT_METHODS = ["efectivo", "transferencia"] as const;

type AccountPaymentMethod = (typeof PAYMENT_METHODS)[number];

interface AccountMovement {
  clientId: string;
  date: string;
  type: AccountMovementType;
  amount: number;
  paymentMethod?: AccountPaymentMethod;
  transferAlias?: string;
  description: string;
  reference?: string;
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

accountMovementSchema.index(
  { uniqueKey: 1 },
  { unique: true, partialFilterExpression: { uniqueKey: { $type: "string" } } },
);

accountMovementSchema.index({ clientId: 1, date: -1 });
accountMovementSchema.index({ date: -1 });

type AccountMovementDocument = HydratedDocument<AccountMovement>;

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
