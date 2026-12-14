import { Router } from 'express';
import { productController } from '../controllers/product.controller';

const storeProductRouter = Router();

storeProductRouter.get('/', productController.listPublic);

export { storeProductRouter };
