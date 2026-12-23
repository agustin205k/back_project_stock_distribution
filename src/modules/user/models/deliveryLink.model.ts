import { model, Schema } from "mongoose";

interface DeliveryLink {
  // La clave del enlace no se guarda: sólo su hash.
  keyHash: string;
  expiresAt: Date;
}

const deliveryLinkSchema = new Schema<DeliveryLink>({
  keyHash: { type: String, required: true, unique: true },
  expiresAt: { type: Date, required: true },
});

// MongoDB borra solo los enlaces vencidos.
deliveryLinkSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

const DeliveryLinkModel = model<DeliveryLink>(
  "DeliveryLink",
  deliveryLinkSchema,
);

export { DeliveryLinkModel };
