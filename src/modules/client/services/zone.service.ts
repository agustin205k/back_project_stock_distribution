import type { DeliveryDay } from '../../../shared/enums/deliveryDay.enum';
import { Zone } from '../models/zone.model';

export interface ZoneData {
  name: string;
  deliveryDays?: DeliveryDay[];
  lat?: number;
  lng?: number;
  color?: string;
  active?: boolean;
}

export const zoneService = {
  create: (data: ZoneData) => Zone.create(data),
  list: () => Zone.find().sort({ name: 1 }),
  findById: (id: string) => Zone.findById(id),
  update: (id: string, data: Partial<ZoneData>) =>
    Zone.findByIdAndUpdate(id, data, { returnDocument: 'after', runValidators: true }),
  remove: (id: string) => Zone.findByIdAndDelete(id),
};
