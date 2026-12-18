import mongoose from 'mongoose';
import dotenv from 'dotenv';

dotenv.config();

// Dentro de connection.transaction() cada operación usa la sesión sin pasarla a mano.
mongoose.set('transactionAsyncLocalStorage', true);

async function connectDb() {
  const mongoUri = process.env.MONGO_URI;

  if (!mongoUri) {
    throw new Error('MONGO_URI no esta definida en las variables de entorno');
  }

  try {
    await mongoose.connect(mongoUri);
    console.log('DB Conectada');
  } catch (error) {
    console.log('ERROR AL CONECTAR DB', error);
    process.exit(1);
  }
}

export { connectDb };
