import { model, Schema } from "mongoose";

// Último número de boleta usado. Hay un solo documento.
const receiptCounterSchema = new Schema<{ _id: string; value: number }>({
  _id: { type: String, required: true },
  value: { type: Number, required: true, default: 0 },
});

const ReceiptCounterModel = model("ReceiptCounter", receiptCounterSchema);

export { ReceiptCounterModel };
