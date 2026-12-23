import { Schema, model } from 'mongoose';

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
    if (!isDuplicateKey(error)) throw error;
    return (await hit())?.count ?? 1;
  }
}
