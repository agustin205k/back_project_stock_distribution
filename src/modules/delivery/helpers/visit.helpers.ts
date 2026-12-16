import { StopStatus } from '../../../shared/enums/stopStatus.enum';

export interface StopStatusUpdate {
  status: StopStatus;
  visitedAt?: Date | null;
  deferredAt?: Date | null;
}

// Estados en los que el cliente fue atendido: la parada queda completada.
export const COMPLETED_VISIT_STATUSES: readonly StopStatus[] = [StopStatus.VISITADO, StopStatus.NO_COMPRO];

// Campos que se guardan al registrar el resultado de una visita.
// - VISITADO / NO_COMPRO: el cliente fue atendido, se registra `visitedAt`.
// - VOLVER_MAS_TARDE: no se pudo atender, se registra `deferredAt` y no hay visita realizada.
// - PENDIENTE: deshace cualquier resultado anterior.
// `deferredAt` no se borra al completar la visita para conservar que la parada fue postergada.
export const buildStopStatusUpdate = (status: StopStatus, now: Date = new Date()): StopStatusUpdate => {
  switch (status) {
    case StopStatus.VISITADO:
    case StopStatus.NO_COMPRO:
      return { status, visitedAt: now };
    case StopStatus.VOLVER_MAS_TARDE:
      return { status, visitedAt: null, deferredAt: now };
    case StopStatus.PENDIENTE:
      return { status, visitedAt: null, deferredAt: null };
    default:
      return { status, visitedAt: null };
  }
};
