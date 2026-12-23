import { app } from './app';
import { connectDb } from './config/connectDb.config';

const PORT = Number(process.env.PORT ?? 3000);

const start = async () => {
  try {
    await connectDb();
  } catch (error) {
    console.error('ERROR AL CONECTAR DB', error);
    process.exit(1);
  }

  app.listen(PORT, () => {
    console.log(`Server corriendo en http://localhost:${PORT}`);
  });
};

start();
