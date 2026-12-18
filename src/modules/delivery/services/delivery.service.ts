import type { Types } from 'mongoose';
import type { DeliveryStatus } from '../../../shared/enums/deliveryStatus.enum';
import type { StopStatus } from '../../../shared/enums/stopStatus.enum';
import { Delivery } from '../models/delivery.model';
import { DeliveryStop } from '../models/deliveryStop.model';
import { GpsPosition } from '../models/gpsPosition.model';
import { buildStopStatusUpdate } from '../helpers/visit.helpers';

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
  updateStatus: (id: string, status: DeliveryStatus, distanceKm?: number) => {
    const update: { status: DeliveryStatus; distanceKm?: number } = { status };
    if (typeof distanceKm === 'number') update.distanceKm = distanceKm;
    return Delivery.findByIdAndUpdate(id, update, { new: true, runValidators: true });
  },

  /** Cantidad de paradas por estado de los repartos con fecha entre `from` y `to` (excluido). */
  async countStopsByStatus(from: Date, to: Date) {
    const deliveries = await Delivery.distinct('_id', { date: { $gte: from, $lt: to } });
    return DeliveryStop.aggregate<{ status: StopStatus; count: number }>([
      { $match: { delivery: { $in: deliveries } } },
      { $group: { _id: '$status', count: { $sum: 1 } } },
      { $project: { _id: 0, status: '$_id', count: 1 } },
    ]);
  },

  createStop: (data: StopData) => DeliveryStop.create(data),
  listStops: (deliveryId: string) =>
    DeliveryStop.find({ delivery: deliveryId }).populate('client').sort({ orderIndex: 1 }),
  findStopById: (stopId: string) => DeliveryStop.findById(stopId),
  updateStopStatus: (stopId: string, status: StopStatus) =>
    DeliveryStop.findByIdAndUpdate(
      stopId,
      buildStopStatusUpdate(status),
      { new: true, runValidators: true },
    ),

  addPosition: (delivery: string, lat: number, lng: number, speed: number | null) =>
    GpsPosition.create({ delivery, lat, lng, speed }),
  listPositions: (deliveryId: string, limit: number) =>
    GpsPosition.find({ delivery: deliveryId }).sort({ at: 1 }).limit(limit),
  findLatestPosition: (deliveryId: string) =>
    GpsPosition.findOne({ delivery: deliveryId }).sort({ at: -1 }).select("lat lng speed at"),
  listAllPositions: (deliveryId: string) => GpsPosition.find({ delivery: deliveryId }).sort({ at: 1 }),
};
