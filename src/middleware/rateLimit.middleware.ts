import type { NextFunction, Request, Response } from 'express';
import { countRateLimitHit } from '../config/rateLimitStore.config';
import { TooManyRequestsError } from '../shared/errors/app.error';

export interface RateLimitOptions {
  /** Nombre del límite: separa los contadores de cada ruta. */
  name: string;
  /** Pedidos permitidos por IP en cada ventana. */
  limit: number;
  windowMs: number;
  message: string;
}

export type HitCounter = (key: string, windowStart: number, windowMs: number) => Promise<number>;

/**
 * Limita los pedidos por IP en ventanas fijas (por ejemplo, 10 cada 15 minutos).
 * Al pasarse responde 429 con `Retry-After`, los segundos que faltan para la próxima ventana.
 */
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
      // Si no se puede contar, se deja pasar: el límite protege, pero no tiene que cortar el servicio.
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
