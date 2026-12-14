import { Schema, model, type InferSchemaType, Types } from 'mongoose';

const clientSchema = new Schema(
  {
    name: { type: String, required: true, trim: true },
    businessName: { type: String, trim: true },
    address: { type: String, required: true, trim: true },
    phone: { type: String, trim: true },
    zone: { type: Types.ObjectId, ref: 'Zone' },
    notes: { type: String, trim: true },
    accountBalanceCents: { type: Number, default: 0 },
    isActive: { type: Boolean, default: true },
    createdBy: { type: Types.ObjectId, ref: 'User' },
  },
  { timestamps: true },
);

clientSchema.index({ zone: 1 });
clientSchema.index({ name: 1 });
clientSchema.index({ isActive: 1 });

export type Client = InferSchemaType<typeof clientSchema>;
export const ClientModel = model('Client', clientSchema);
