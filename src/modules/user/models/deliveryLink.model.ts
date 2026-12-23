import { model, Schema } from "mongoose";

interface DeliveryLink {
  keyHash: string;
  expiresAt: Date;
}

const deliveryLinkSchema = new Schema<DeliveryLink>({
  keyHash: { type: String, required: true, unique: true },
  expiresAt: { type: Date, required: true },
});

deliveryLinkSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

const DeliveryLinkModel = model<DeliveryLink>(
  "DeliveryLink",
  deliveryLinkSchema,
);

export { DeliveryLinkModel };
