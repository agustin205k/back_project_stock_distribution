import {
  ClientMovement,
  type ClientMovementType,
  type ClientPaymentMethod,
} from '../models/clientMovement.model';

export interface ClientMovementData {
  client: string;
  type: ClientMovementType;
  amount: number;
  paymentMethod?: ClientPaymentMethod;
  note?: string;
  recordedBy: string;
}

export const clientMovementService = {
  create: (data: ClientMovementData) => ClientMovement.create(data),
};
