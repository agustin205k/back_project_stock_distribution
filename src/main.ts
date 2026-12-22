import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import { connectDb } from './config/connectDb.config';
import { errorHandler } from './middleware/errorHandler.middleware';
import { userRouter } from './modules/user/routes/user.router';
import { productRouter } from './modules/product/routes/product.router';
import { clientRouter } from './modules/client/routes/client.router';
import { inventoryRouter } from './modules/inventory/routes/inventory.router';
import { saleRouter } from './modules/sale/routes/sale.router';
import { accountsRouter } from './modules/account/routes/account.router';
import { orderRouter } from './modules/order/routes/order.router';
import { deliveryRouter } from './modules/delivery/routes/delivery.router';
import { gpsRouter } from './modules/gps/routes/gpsPosition.router';
import { supplierRouter } from './modules/settlement/routes/supplier.router';
import { purchaseRouter } from './modules/settlement/routes/purchase.router';
import { settlementRouter } from './modules/settlement/routes/settlement.router';

const app = express();

const allowedOrigins = (process.env.CORS_ORIGIN ?? 'http://localhost:5173,http://localhost:5174')
  .split(',')
  .map((origin) => origin.trim())
  .filter((origin) => origin.length > 0);

app.use(express.json());
app.use(cors({ origin: allowedOrigins }));

app.get('/health', (req, res) => {
  res.json({ status: 'ok' });
});

app.use('/users', userRouter);
app.use('/products', productRouter);
app.use('/clients', clientRouter);
app.use('/inventory', inventoryRouter);
app.use('/sales', saleRouter);
app.use('/orders', orderRouter);
app.use('/accounts', accountsRouter);
app.use('/deliveries', deliveryRouter);
app.use('/gps', gpsRouter);
app.use('/suppliers', supplierRouter);
app.use('/purchases', purchaseRouter);
app.use('/settlements', settlementRouter);

app.use(errorHandler);

const PORT = Number(process.env.PORT ?? 3000);

const start = async () => {
  await connectDb();
  app.listen(PORT, () => {
    console.log(`Server corriendo en http://localhost:${PORT}`);
  });
};

start();
