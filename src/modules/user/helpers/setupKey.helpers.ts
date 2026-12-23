import { createHash, timingSafeEqual } from "node:crypto";

const SETUP_KEY_HASH =
  "6cd18cd4f1bad7bc8becb9e0a2499d85a5ee957ec7ea607d04edaca62ee080f4";

export function isSetupKey(key: string): boolean {
  const received = createHash("sha256").update(key).digest();

  return timingSafeEqual(received, Buffer.from(SETUP_KEY_HASH, "hex"));
}
