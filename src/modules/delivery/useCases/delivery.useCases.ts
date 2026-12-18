import type { DeliveryStatus } from '../../../shared/enums/deliveryStatus.enum';
import type { StopStatus } from '../../../shared/enums/stopStatus.enum';
import { UserRole } from '../../../shared/enums/role.enum';
import { ForbiddenError, NotFoundError } from '../../../shared/errors/app.error';
import type { AuthenticatedUser } from '../../../middleware/jwt.middleware';
import { deliveryService, type DeliveryData, type StopData } from '../services/delivery.service';
import { computeDistanceKm } from '../helpers/delivery.helpers';

const ownFilter = (user: AuthenticatedUser) => (user.role === UserRole.ADMIN ? {} : { driver: user.id });

const assertCanAccessDelivery = async (deliveryId: string, user: AuthenticatedUser) => {
  const delivery = await deliveryService.findById(deliveryId);
  if (!delivery) {
    throw new NotFoundError('Reparto no encontrado');
  }
  if (user.role !== UserRole.ADMIN && String(delivery.driver) !== user.id) {
    throw new ForbiddenError('Este reparto no te pertenece');
  }
  return delivery;
};

export const deliveryUseCases = {
  create: (data: DeliveryData) => deliveryService.create(data),

  list: (user: AuthenticatedUser) => deliveryService.list(ownFilter(user)),

  async getById(id: string, user: AuthenticatedUser) {
    return assertCanAccessDelivery(id, user);
  },

  async updateStatus(id: string, status: DeliveryStatus, user: AuthenticatedUser) {
    await assertCanAccessDelivery(id, user);
    let distanceKm: number | undefined;
    if (status === 'FINALIZADO') {
      const positions = await deliveryService.listAllPositions(id);
      distanceKm = computeDistanceKm(positions.map((p) => ({ lat: p.lat, lng: p.lng })));
    }
    return deliveryService.updateStatus(id, status, distanceKm);
  },

  async createStop(data: StopData, user: AuthenticatedUser) {
    await assertCanAccessDelivery(String(data.delivery), user);
    return deliveryService.createStop(data);
  },

  async listStops(deliveryId: string, user: AuthenticatedUser) {
    await assertCanAccessDelivery(deliveryId, user);
    return deliveryService.listStops(deliveryId);
  },

  async updateStopStatus(stopId: string, status: StopStatus, user: AuthenticatedUser) {
    const stop = await deliveryService.findStopById(stopId);
    if (!stop) {
      throw new NotFoundError('Parada no encontrada');
    }
    await assertCanAccessDelivery(String(stop.delivery), user);
    return deliveryService.updateStopStatus(stopId, status);
  },

  async addPosition(deliveryId: string, user: AuthenticatedUser, lat: number, lng: number, speed: number | null) {
    await assertCanAccessDelivery(deliveryId, user);
    return deliveryService.addPosition(deliveryId, lat, lng, speed);
  },

  async listPositions(deliveryId: string, user: AuthenticatedUser, limit: number) {
    await assertCanAccessDelivery(deliveryId, user);
    return deliveryService.listPositions(deliveryId, limit);
  },

  async getLatestPosition(deliveryId: string, user: AuthenticatedUser) {
    await assertCanAccessDelivery(deliveryId, user);
    return deliveryService.findLatestPosition(deliveryId);
  },
};
