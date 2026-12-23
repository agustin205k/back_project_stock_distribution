import { createHash, timingSafeEqual } from "node:crypto";

// Huella (SHA-256) de la clave del enlace para crear los datos de la cuenta.
// La clave es al azar y no está en el repo: de la huella no se puede sacar.
// El enlace sirve una sola vez; ver usersServices.createCredentials.
const SETUP_KEY_HASH =
  "6cd18cd4f1bad7bc8becb9e0a2499d85a5ee957ec7ea607d04edaca62ee080f4";

export function isSetupKey(key: string): boolean {
  const received = createHash("sha256").update(key).digest();

  return timingSafeEqual(received, Buffer.from(SETUP_KEY_HASH, "hex"));
}
