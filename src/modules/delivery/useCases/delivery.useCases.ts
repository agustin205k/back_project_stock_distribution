import { DeliveryStatus } from '../../../shared/enums/deliveryStatus.enum';
import type { StopStatus } from '../../../shared/enums/stopStatus.enum';
import { UserRole } from '../../../shared/enums/role.enum';
import { BadRequestError, ConflictError, ForbiddenError, NotFoundError } from '../../../shared/errors/app.error';
import type { AuthenticatedUser } from '../../../middleware/jwt.middleware';
import { deliveryOrderUseCases } from './deliveryOrder.useCases';
import { deliveryService, type DeliveryData, type StopData } from '../services/delivery.service';
import { computeDistanceKm } from '../helpers/delivery.helpers';
import {
  canAddStops,
  isVisitOnOtherDay,
  latestVisitPerClient,
  lookbackStart,
  summarizeOrdersByClient,
} from '../helpers/clientStatus.helpers';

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

// Clientes a consultar: los pedidos explícitamente o, si no hay, los de las paradas del reparto.
const resolveClientIds = async (deliveryId: string, requested?: string[]) => {
  if (requested) return requested;
  const stops = await deliveryService.listStops(deliveryId);
  return stops.map((stop) => String((stop.client as { _id?: unknown })?._id ?? stop.client));
};

export const deliveryUseCases = {
  create: (data: DeliveryData) => deliveryService.create(data),

  list: (user: AuthenticatedUser) => deliveryService.list(ownFilter(user)),

  async getById(id: string, user: AuthenticatedUser) {
    return assertCanAccessDelivery(id, user);
  },

  async updateStatus(id: string, status: DeliveryStatus, user: AuthenticatedUser) {
    const delivery = await assertCanAccessDelivery(id, user);
    // RENDIDO lo pone solo el cierre de caja, que también devuelve el camión al stock.
    if (status === DeliveryStatus.RENDIDO) {
      throw new BadRequestError('El reparto queda rendido al cerrar su caja');
    }
    if (delivery.status === DeliveryStatus.RENDIDO) {
      throw new ConflictError('El reparto ya fue rendido y no se puede cambiar');
    }
    let distanceKm: number | undefined;
    if (status === 'FINALIZADO') {
      const positions = await deliveryService.listAllPositions(id);
      distanceKm = computeDistanceKm(positions.map((p) => ({ lat: p.lat, lng: p.lng })));
    }
    return deliveryService.updateStatus(id, status, distanceKm);
  },

  async createStop(data: StopData, user: AuthenticatedUser) {
    const delivery = await assertCanAccessDelivery(String(data.delivery), user);
    if (!canAddStops(delivery.status)) {
      throw new BadRequestError('Solo se pueden agregar clientes a repartos planificados o en ruta');
    }

    const client = await deliveryService.findClientById(String(data.client));
    if (!client) {
      throw new NotFoundError('Cliente no encontrado');
    }
    if (!client.active) {
      throw new BadRequestError('El cliente está inactivo');
    }
    if (await deliveryService.findStopByClient(String(data.delivery), String(data.client))) {
      throw new ConflictError('El cliente ya está en este reparto');
    }

    // La parada nueva va al final de la ruta planificada.
    const last = await deliveryService.findLastStop(String(data.delivery));
    return deliveryService.createStop({ ...data, orderIndex: last ? last.orderIndex + 1 : 0 });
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
    await deliveryOrderUseCases.assertCanReactivate(stop, status);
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

  // Última visita completada de cada cliente en un día distinto al del reparto, dentro de la ventana de 14 días.
  async listPreviousVisits(deliveryId: string, user: AuthenticatedUser, requested?: string[]) {
    const delivery = await assertCanAccessDelivery(deliveryId, user);
    const clientIds = await resolveClientIds(deliveryId, requested);
    if (clientIds.length === 0) return [];
    const stops = await deliveryService.findCompletedStops(clientIds, deliveryId, lookbackStart());
    const visits = stops
      .filter((stop) => stop.visitedAt && isVisitOnOtherDay(stop.visitedAt, delivery.date))
      .map((stop) => ({
        client: String(stop.client),
        delivery: String(stop.delivery),
        status: stop.status,
        visitedAt: stop.visitedAt as Date,
      }));
    return latestVisitPerClient(visits);
  },

  // Pedidos (no anulados) de cada cliente en los últimos 14 días. Los pedidos de la tienda pública no
  // tienen cliente vinculado y por eso no se cuentan.
  async listClientOrders(deliveryId: string, user: AuthenticatedUser, requested?: string[]) {
    await assertCanAccessDelivery(deliveryId, user);
    const clientIds = await resolveClientIds(deliveryId, requested);
    if (clientIds.length === 0) return [];
    const orders = await deliveryService.findOrdersByClients(clientIds, lookbackStart());
    return summarizeOrdersByClient(orders as { client: { toString(): string }; createdAt: Date }[]);
  },

  async getLatestPosition(deliveryId: string, user: AuthenticatedUser) {
    await assertCanAccessDelivery(deliveryId, user);
    return deliveryService.findLatestPosition(deliveryId);
  },
};
