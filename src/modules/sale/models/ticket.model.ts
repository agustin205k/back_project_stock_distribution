import { Schema, model, type InferSchemaType, Types } from 'mongoose';
import { PaymentMethod } from '../../../shared/enums/paymentMethod.enum';

const ticketSchema = new Schema(
  {
    order: { type: Types.ObjectId, ref: 'Order', required: true, unique: true },
    ticketNumber: { type: String, required: true, unique: true, trim: true },
    issuedAt: { type: Date, default: Date.now },
    totalCents: { type: Number, required: true, min: 0 },
    paymentMethod: {
      type: String,
      enum: Object.values(PaymentMethod),
      required: true,
    },
    amountPaidCents: { type: Number, required: true, min: 0 },
    balanceCents: { type: Number, default: 0, min: 0 },
  },
  { timestamps: true },
);

export type Ticket = InferSchemaType<typeof ticketSchema>;
export const TicketModel = model('Ticket', ticketSchema);
