import { app } from './app';
import { connectDb } from './config/connectDb.config';

/**
 * Servidor para desarrollo local y para hosts tradicionales (pnpm dev / pnpm start).
 * En Vercel no se usa: allí se despliega directamente la app de src/app.ts.
 */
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
