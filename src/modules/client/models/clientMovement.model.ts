import { Schema, model, type Types } from 'mongoose';
import { PaymentMethod } from '../../../shared/enums/paymentMethod.enum';

export type ClientMovementType = 'cargo' | 'pago';
export type ClientPaymentMethod = PaymentMethod.EFECTIVO | PaymentMethod.TRANSFERENCIA;

/**
 * Pagos y cargos sueltos de la cuenta corriente. Las ventas no se copian acá:
 * ya suman a la cuenta con su total y lo pagado. Un error se corrige con otro movimiento.
 */
export interface IClientMovement {
  client: Types.ObjectId;
  type: ClientMovementType;
  amount: number;
  paymentMethod?: ClientPaymentMethod;
  note?: string;
  recordedBy: Types.ObjectId;
  createdAt: Date;
}

const clientMovementSchema = new Schema<IClientMovement>(
  {
    client: { type: Schema.Types.ObjectId, ref: 'Client', required: true, index: true },
    type: { type: String, enum: ['cargo', 'pago'], required: true },
    amount: { type: Number, required: true, min: 0.01 },
    paymentMethod: { type: String, enum: [PaymentMethod.EFECTIVO, PaymentMethod.TRANSFERENCIA] },
    note: { type: String, trim: true },
    recordedBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  },
  { timestamps: true },
);

export const ClientMovement = model<IClientMovement>('ClientMovement', clientMovementSchema);
