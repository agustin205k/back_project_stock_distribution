import { ARGENTINA_OFFSET_MS } from './day.util';

export const MONTH_PATTERN = /^\d{4}-(0[1-9]|1[0-2])$/;

/** Mes actual en hora de Argentina, como AAAA-MM. */
export function currentMonth(now = new Date()): string {
  return new Date(now.getTime() - ARGENTINA_OFFSET_MS).toISOString().slice(0, 7);
}

/** Desde el 1 del mes a las 00:00 de Argentina hasta el 1 del mes siguiente (excluido). */
export function monthRange(month: string): { from: Date; to: Date } {
  const [year, number] = month.split('-').map(Number);
  return {
    from: new Date(Date.UTC(year, number - 1, 1) + ARGENTINA_OFFSET_MS),
    to: new Date(Date.UTC(year, number, 1) + ARGENTINA_OFFSET_MS),
  };
}
