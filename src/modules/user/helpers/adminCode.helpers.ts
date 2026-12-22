import { createHash, timingSafeEqual } from "node:crypto";

export const MIN_ADMIN_CODE_LENGTH = 6;
export const MAX_ADMIN_CODE_LENGTH = 30;

/**
 * Código inicial del servidor: vale hasta que el administrador elige el suyo
 * desde la app. Falla si falta o es muy corto.
 */
export function configuredAdminCode(): string {
  const code = process.env.ADMIN_CODE?.trim() ?? "";

  if (code.length < MIN_ADMIN_CODE_LENGTH) {
    throw new Error("ADMIN-CODE-NOT-CONFIGURED");
  }

  return code;
}

/** Compara sin que el tiempo de respuesta delate cuánto se acertó. */
export function isSameCode(received: string, expected: string): boolean {
  const hash = (text: string) => createHash("sha256").update(text).digest();

  return timingSafeEqual(hash(received), hash(expected));
}
