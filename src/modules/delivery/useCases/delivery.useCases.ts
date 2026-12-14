import type { DeliveryStatus } from '../../../shared/enums/deliveryStatus.enum';
import type { StopStatus } from '../../../shared/enums/stopStatus.enum';
import { UserRole } from '../../../shared/enums/role.enum';
import { ForbiddenError, NotFoundError } from '../../../shared/errors/app.error';
import type { AuthenticatedUser } from '../../../middleware/jwt.middleware';
import { deliveryService, type DeliveryData, type StopData } from '../services/delivery.service';

const ownFilter = (user: AuthenticatedUser) =>
  user.role === UserRole.ADMIN ? {} : { driver: user.id };

export const deliveryUseCases = {
  create: (data: DeliveryData) => deliveryService.create(data),

  list: (user: AuthenticatedUser) => deliveryService.list(ownFilter(user)),

  async getById(id: string) {
    const delivery = await deliveryService.findById(id);
    if (!delivery) {
      throw new NotFoundError('Reparto no encontrado');
    }
    return delivery;
  },

  async updateStatus(id: string, status: DeliveryStatus, user: AuthenticatedUser) {
    const delivery = await deliveryService.findById(id);
    if (!delivery) {
      throw new NotFoundError('Reparto no encontrado');
    }
    if (user.role !== UserRole.ADMIN && String(delivery.driver) !== user.id) {
      throw new ForbiddenError('Este reparto no te pertenece');
    }
    return deliveryService.updateStatus(id, status);
  },

  createStop: (data: StopData) => deliveryService.createStop(data),
  listStops: (deliveryId: string) => deliveryService.listStops(deliveryId),
  updateStopStatus: (stopId: string, status: StopStatus) =>
    deliveryService.updateStopStatus(stopId, status),

  addPosition: (deliveryId: string, lat: number, lng: number) =>
    deliveryService.addPosition(deliveryId, lat, lng),
  listPositions: (deliveryId: string) => deliveryService.listPositions(deliveryId),
};
