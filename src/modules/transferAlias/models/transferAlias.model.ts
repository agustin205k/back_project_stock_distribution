import { Schema, model, type InferSchemaType, Types } from 'mongoose';

const transferAliasSchema = new Schema(
  {
    alias: { type: String, required: true, unique: true, trim: true, lowercase: true, maxlength: 60 },
    holder: { type: String, trim: true, maxlength: 80 },
    isActive: { type: Boolean, required: true, default: true },
    createdBy: { type: Types.ObjectId, ref: 'User', required: true },
  },
  { timestamps: true },
);

export type TransferAlias = InferSchemaType<typeof transferAliasSchema>;
export const TransferAliasModel = model('TransferAlias', transferAliasSchema);
