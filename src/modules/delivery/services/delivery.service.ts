import type { Types } from 'mongoose';
import type { DeliveryStatus } from '../../../shared/enums/deliveryStatus.enum';
import type { StopStatus } from '../../../shared/enums/stopStatus.enum';
import { Delivery } from '../models/delivery.model';
import { DeliveryStop } from '../models/deliveryStop.model';
import { GpsPosition } from '../models/gpsPosition.model';

export interface DeliveryData {
  driver?: Types.ObjectId | string | null;
  date?: Date;
  status?: DeliveryStatus;
  vehicle?: string;
  notes?: string;
}

export interface StopData {
  delivery: Types.ObjectId | string;
  client: Types.ObjectId | string;
  order?: Types.ObjectId | string | null;
  status?: StopStatus;
  orderIndex?: number;
  notes?: string;
}

export const deliveryService = {
  create: (data: DeliveryData) => Delivery.create(data),
  list: (filter: Record<string, unknown> = {}) =>
    Delivery.find(filter).populate('driver', 'name email').sort({ date: -1 }),
  findById: (id: string) => Delivery.findById(id),
  updateStatus: (id: string, status: DeliveryStatus) =>
    Delivery.findByIdAndUpdate(id, { status }, { new: true, runValidators: true }),

  createStop: (data: StopData) => DeliveryStop.create(data),
  listStops: (deliveryId: string) =>
    DeliveryStop.find({ delivery: deliveryId }).populate('client').sort({ orderIndex: 1 }),
  updateStopStatus: (stopId: string, status: StopStatus) =>
    DeliveryStop.findByIdAndUpdate(
      stopId,
      { status, visitedAt: status === 'VISITADO' ? new Date() : null },
      { new: true, runValidators: true },
    ),

  addPosition: (delivery: string, lat: number, lng: number) =>
    GpsPosition.create({ delivery, lat, lng }),
  listPositions: (deliveryId: string) =>
    GpsPosition.find({ delivery: deliveryId }).sort({ at: 1 }),
};
