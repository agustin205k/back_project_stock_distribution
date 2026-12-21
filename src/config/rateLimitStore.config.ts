import { Schema, model } from 'mongoose';

/**
 * Contador de pedidos por ventana de tiempo, guardado en MongoDB.
 *
 * En Vercel cada pedido puede caer en una instancia distinta, así que un contador en memoria
 * no sirve: se guarda en la base. Cada ventana es un documento que MongoDB borra solo al vencer.
 */
const rateLimitHitSchema = new Schema<{ _id: string; count: number; expiresAt: Date }>(
  {
    _id: { type: String, required: true },
    count: { type: Number, default: 0 },
    expiresAt: { type: Date, required: true },
  },
  { versionKey: false },
);
rateLimitHitSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

export const RateLimitHit = model('RateLimitHit', rateLimitHitSchema);

const isDuplicateKey = (error: unknown) =>
  typeof error === 'object' && error !== null && (error as { code?: number }).code === 11000;

/** Suma un pedido a la ventana de `key` que empieza en `windowStart` y devuelve cuántos lleva. */
export async function countRateLimitHit(key: string, windowStart: number, windowMs: number) {
  const hit = () =>
    RateLimitHit.findOneAndUpdate(
      { _id: `${key}:${windowStart}` },
      { $inc: { count: 1 }, $setOnInsert: { expiresAt: new Date(windowStart + windowMs) } },
      { upsert: true, returnDocument: 'after' },
    ).lean();
  try {
    return (await hit())?.count ?? 1;
  } catch (error) {
    // Dos pedidos a la vez pueden crear la misma ventana: el segundo reintenta y suma.
    if (!isDuplicateKey(error)) throw error;
    return (await hit())?.count ?? 1;
  }
}
