import type { NextFunction, Request, Response } from 'express';
import { countRateLimitHit } from '../config/rateLimitStore.config';
import { TooManyRequestsError } from '../shared/errors/app.error';

export interface RateLimitOptions {
  name: string;
  limit: number;
  windowMs: number;
  message: string;
}

export type HitCounter = (key: string, windowStart: number, windowMs: number) => Promise<number>;

export function rateLimit(
  options: RateLimitOptions,
  countHit: HitCounter = countRateLimitHit,
  now: () => number = Date.now,
) {
  return async (req: Request, res: Response, next: NextFunction) => {
    const time = now();
    const windowStart = Math.floor(time / options.windowMs) * options.windowMs;
    const ip = req.ip ?? req.socket?.remoteAddress ?? 'sin-ip';

    let hits: number;
    try {
      hits = await countHit(`${options.name}:${ip}`, windowStart, options.windowMs);
    } catch (error) {
      console.error(`No se pudo contar el pedido para el límite ${options.name}`, error);
      return next();
    }

    if (hits > options.limit) {
      const seconds = Math.ceil((windowStart + options.windowMs - time) / 1000);
      res.setHeader('Retry-After', String(seconds));
      return next(new TooManyRequestsError(options.message));
    }
    next();
  };
}
