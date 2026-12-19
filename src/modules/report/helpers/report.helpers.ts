import { StopStatus } from '../../../shared/enums/stopStatus.enum';

export interface StopCount {
  status: StopStatus;
  count: number;
}

/** Resume las paradas del día. Las omitidas no cuentan: no hay que visitarlas. */
export function summarizeStops(counts: StopCount[]) {
  const of = (status: StopStatus) => counts.find((item) => item.status === status)?.count ?? 0;
  const done = of(StopStatus.VISITADO);
  const pending = of(StopStatus.PENDIENTE);
  const revisit = of(StopStatus.VOLVER_MAS_TARDE);
  const notBought = of(StopStatus.NO_COMPRO);
  return { total: done + pending + revisit + notBought, done, pending, revisit, notBought };
}
