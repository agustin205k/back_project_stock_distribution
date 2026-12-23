import { DeliveryLinkModel } from "../models/deliveryLink.model";

const deliveryLinkService = {
  create: async (keyHash: string, expiresAt: Date): Promise<void> => {
    await DeliveryLinkModel.create({ keyHash, expiresAt });
  },

  /** Usa el enlace y lo borra en una sola operación: vale una sola vez. */
  use: async (keyHash: string): Promise<boolean> => {
    const link = await DeliveryLinkModel.findOneAndDelete({
      keyHash,
      expiresAt: { $gt: new Date() },
    });

    return link !== null;
  },
};

export { deliveryLinkService };
