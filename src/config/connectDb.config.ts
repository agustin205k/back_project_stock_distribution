import mongoose from 'mongoose';
import dotenv from 'dotenv';

dotenv.config();

// Dentro de connection.transaction() cada operación usa la sesión sin pasarla a mano.
mongoose.set('transactionAsyncLocalStorage', true);

let connecting: Promise<typeof mongoose> | null = null;

/**
 * Conecta a MongoDB una sola vez y reutiliza la conexión.
 *
 * En Vercel cada instancia atiende muchas peticiones: la conexión se abre en la
 * primera y las siguientes la reutilizan. Si falla, se lanza el error (no se
 * cierra el proceso) y la próxima petición vuelve a intentar.
 */
async function connectDb() {
  if (mongoose.connection.readyState === 1) {
    return mongoose;
  }

  const mongoUri = process.env.MONGO_URI;
  if (!mongoUri) {
    throw new Error('MONGO_URI no esta definida en las variables de entorno');
  }

  connecting ??= mongoose
    .connect(mongoUri, { serverSelectionTimeoutMS: 10_000 })
    .then((connection) => {
      console.log('DB Conectada');
      return connection;
    })
    .catch((error) => {
      connecting = null;
      throw error;
    });

  return connecting;
}

export { connectDb };
