import 'dotenv/config';
import express, { type NextFunction, type Request, type Response } from 'express';
import cors from 'cors';
import { connectDb } from './config/connectDb.config';
import { errorHandler } from './middleware/errorHandler.middleware';
import { authRouter } from './modules/auth/routes/auth.router';
import { userRouter } from './modules/user/routes/user.router';
import { productRouter } from './modules/product/routes/product.router';
import { storeProductRouter } from './modules/product/routes/storeProduct.router';
import { containerRouter } from './modules/product/routes/container.router';
import { clientRouter } from './modules/client/routes/client.router';
import { zoneRouter } from './modules/client/routes/zone.router';
import { departmentRouter } from './modules/department/routes/department.router';
import { inventoryRouter } from './modules/inventory/routes/inventory.router';
import { deliveryRouter } from './modules/delivery/routes/delivery.router';
import { orderRouter } from './modules/sale/routes/order.router';
import { storeOrderRouter } from './modules/sale/routes/storeOrder.router';
import { saleRouter } from './modules/sale/routes/sale.router';
import { settlementRouter } from './modules/settlement/routes/settlement.router';
import { purchaseRouter } from './modules/settlement/routes/purchase.router';
import { supplierRouter } from './modules/settlement/routes/supplier.router';
import { reportRouter } from './modules/report/routes/report.router';
import { parseAllowedOrigins } from './shared/utils/cors.util';

const app = express();

app.disable('x-powered-by');
// Detrás del proxy de Vercel: req.ip es la IP real del cliente (la usa el límite de intentos).
app.set('trust proxy', 1);
app.use(express.json());
app.use(cors({ origin: parseAllowedOrigins(process.env.CORS_ORIGIN) }));

// Rutas públicas que no necesitan la base: responden aunque MongoDB no esté disponible.
app.get('/', (_req, res) => {
  res.json({ name: 'Azahares API', status: 'ok' });
});

app.get('/health', (_req, res) => {
  res.json({ status: 'ok' });
});

// Asegura la conexión a la base antes de atender cada petición (se reutiliza).
app.use(async (_req: Request, _res: Response, next: NextFunction) => {
  try {
    await connectDb();
    next();
  } catch (error) {
    next(error);
  }
});

app.use('/auth', authRouter);
app.use('/users', userRouter);
app.use('/products', productRouter);
app.use('/store/products', storeProductRouter);
app.use('/containers', containerRouter);
app.use('/clients', clientRouter);
app.use('/zones', zoneRouter);
app.use('/departments', departmentRouter);
app.use('/inventory', inventoryRouter);
app.use('/deliveries', deliveryRouter);
app.use('/sales/orders', orderRouter);
app.use('/store/orders', storeOrderRouter);
app.use('/sales', saleRouter);
app.use('/settlements', settlementRouter);
app.use('/suppliers', supplierRouter);
app.use('/purchases', purchaseRouter);
app.use('/reports', reportRouter);

// Cualquier ruta que no exista responde 404 en JSON (en vez del HTML de Express).
app.use((_req: Request, res: Response) => {
  res.status(404).json({ message: 'Ruta no encontrada' });
});

app.use(errorHandler);

// Vercel detecta este archivo (src/app.ts) y usa la app exportada por defecto.
export { app };
export default app;
