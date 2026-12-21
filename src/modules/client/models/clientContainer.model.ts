import { Schema, model, type Types } from 'mongoose';

/** Por qué un envase o producto no volvió y no se le sigue pidiendo al cliente. */
export enum ContainerLossReason {
  ROTO = 'ROTO',
  PERDIDO = 'PERDIDO',
  OTRO = 'OTRO',
}

/**
 * Lo que el cliente tiene en préstamo y debe devolver: envases (sifones, bidones) o productos
 * (por ejemplo un dispenser de frío/calor). Cada registro es de un envase o de un producto, nunca
 * de los dos, y guarda lo que se le dejó en una visita, lo que devolvió y lo que no va a volver
 * (roto, perdido…) con su motivo.
 * Lo que tiene por devolver es la suma de entregados menos devueltos y no devueltos.
 */
export interface IClientContainer {
  client: Types.ObjectId;
  container?: Types.ObjectId | null;
  product?: Types.ObjectId | null;
  stop?: Types.ObjectId | null;
  delivered: number;
  returned: number;
  missing: number;
  missingReason?: ContainerLossReason | null;
  note?: string;
  recordedBy: Types.ObjectId;
  createdAt: Date;
}

const clientContainerSchema = new Schema<IClientContainer>(
  {
    client: { type: Schema.Types.ObjectId, ref: 'Client', required: true, index: true },
    container: { type: Schema.Types.ObjectId, ref: 'Container', default: null },
    product: { type: Schema.Types.ObjectId, ref: 'Product', default: null },
    stop: { type: Schema.Types.ObjectId, ref: 'DeliveryStop', default: null },
    delivered: { type: Number, default: 0, min: 0 },
    returned: { type: Number, default: 0, min: 0 },
    missing: { type: Number, default: 0, min: 0 },
    missingReason: {
      type: String,
      enum: [...Object.values(ContainerLossReason), null],
      default: null,
    },
    note: { type: String, trim: true },
    recordedBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  },
  { timestamps: true },
);

export const ClientContainer = model<IClientContainer>('ClientContainer', clientContainerSchema);
