import mongoose from 'mongoose';
import dotenv from 'dotenv';

dotenv.config();

mongoose.set('transactionAsyncLocalStorage', true);

let connecting: Promise<typeof mongoose> | null = null;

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
