import { Schema, model, type InferSchemaType } from 'mongoose';
import { DeliveryDay } from '../../../shared/enums/deliveryDay.enum';

const zoneSchema = new Schema(
  {
    name: { type: String, required: true, unique: true, trim: true },
    description: { type: String, trim: true },
    deliveryDays: {
      type: [String],
      enum: Object.values(DeliveryDay),
      default: [],
    },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true },
);

export type Zone = InferSchemaType<typeof zoneSchema>;
export const ZoneModel = model('Zone', zoneSchema);
