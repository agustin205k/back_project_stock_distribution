import mongoose from 'mongoose';
import dotenv from 'dotenv';

dotenv.config();

async function connectDb() {
  try {
    await mongoose.connect(process.env.MONGO_URI as string);
    console.log('DB Conectada');
  } catch (error) {
    console.log('ERROR AL CONECTAR DB', error);
    process.exit(1);
  }
}

export { connectDb };
