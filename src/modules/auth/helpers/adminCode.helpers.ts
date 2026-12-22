import { createHash, timingSafeEqual } from 'node:crypto';

export const ADMIN_CODE_MIN_LENGTH = 6;

const digest = (value: string) => createHash('sha256').update(value).digest();

/** Compara el código en tiempo constante, para que la demora no dé pistas. */
export function matchesAdminCode(candidate: string, code: string) {
  return timingSafeEqual(digest(candidate), digest(code));
}
