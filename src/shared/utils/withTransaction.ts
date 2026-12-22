import mongoose, { type ClientSession } from "mongoose";

async function withTransaction<T>(
  operation: (session: ClientSession) => Promise<T>,
): Promise<T> {
  const session = await mongoose.startSession();

  try {
    let result: T | undefined;

    await session.withTransaction(async () => {
      result = await operation(session);
    });

    if (result === undefined) {
      throw new Error("TRANSACCION-SIN-RESULTADO");
    }

    return result;
  } finally {
    await session.endSession();
  }
}

function isTransactionsUnsupportedError(error: unknown): boolean {
  if (typeof error !== "object" || error === null) {
    return false;
  }

  const code = (error as { code?: number }).code;
  const message = (error as { message?: string }).message ?? "";

  return (
    code === 20 ||
    message.includes("Transaction numbers are only allowed on a replica set")
  );
}

function isDuplicateError(error: unknown): boolean {
  if (typeof error !== "object" || error === null) {
    return false;
  }

  return (error as { code?: number }).code === 11000;
}

export { withTransaction, isTransactionsUnsupportedError, isDuplicateError };
