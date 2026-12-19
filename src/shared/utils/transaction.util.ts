import mongoose from 'mongoose';

/**
 * Ejecuta `work` en una transacción: si algo falla, no queda nada guardado a medias.
 * Las operaciones de adentro se suman solas por `transactionAsyncLocalStorage`.
 */
export const transactionRunner = {
  run: <T>(work: () => Promise<T>): Promise<T> =>
    mongoose.connection.transaction(work) as Promise<T>,
};
