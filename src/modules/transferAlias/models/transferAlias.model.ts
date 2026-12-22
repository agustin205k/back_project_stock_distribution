import { Schema, model, type InferSchemaType, Types } from 'mongoose';

/** Alias al que los clientes transfieren. No se borra: se da de baja para no perder su historial. */
const transferAliasSchema = new Schema(
  {
    alias: { type: String, required: true, unique: true, trim: true, lowercase: true, maxlength: 60 },
    /** De quién es la cuenta. */
    holder: { type: String, trim: true, maxlength: 80 },
    isActive: { type: Boolean, required: true, default: true },
    createdBy: { type: Types.ObjectId, ref: 'User', required: true },
  },
  { timestamps: true },
);

export type TransferAlias = InferSchemaType<typeof transferAliasSchema>;
export const TransferAliasModel = model('TransferAlias', transferAliasSchema);
