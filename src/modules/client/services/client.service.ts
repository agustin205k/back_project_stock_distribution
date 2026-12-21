import type { Types } from 'mongoose';
import { Client } from '../models/client.model';
import type { DeliveryDay } from '../../../shared/enums/deliveryDay.enum';

export interface ClientData {
  name: string;
  phone?: string;
  address?: string;
  lat?: number | null;
  lng?: number | null;
  municipality?: string | null;
  department?: string | null;
  zone?: Types.ObjectId | string | null;
  deliveryDay?: DeliveryDay | null;
  creditLimit?: number;
  notes?: string;
  active?: boolean;
}

export const clientService = {
  create: (data: ClientData) => Client.create(data),
  list: () => Client.find().populate('zone').sort({ name: 1 }),
  findById: (id: string) => Client.findById(id).populate('zone'),
  update: (id: string, data: Partial<ClientData>) =>
    Client.findByIdAndUpdate(id, data, { returnDocument: 'after', runValidators: true }).populate('zone'),
  remove: (id: string) => Client.findByIdAndDelete(id),
  countByZone: (zone: string) => Client.countDocuments({ zone }),
};
