// Argentina no cambia la hora: siempre UTC-3.
export const ARGENTINA_OFFSET_MS = 3 * 60 * 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;

export interface DayRange {
  /** AAAA-MM-DD en hora de Argentina. */
  day: string;
  from: Date;
  /** Excluido: es el comienzo del día siguiente. */
  to: Date;
}

/** El día de `now` en Argentina, con su comienzo y su fin. */
export function dayRange(now = new Date()): DayRange {
  const day = new Date(now.getTime() - ARGENTINA_OFFSET_MS).toISOString().slice(0, 10);
  const from = new Date(Date.parse(`${day}T00:00:00Z`) + ARGENTINA_OFFSET_MS);
  return { day, from, to: new Date(from.getTime() + DAY_MS) };
}
