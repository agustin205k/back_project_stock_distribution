import { Router } from 'express';
import { body } from 'express-validator';
import { authorize } from '../../../middleware/authorize.middleware';
import { authenticate } from '../../../middleware/jwt.middleware';
import { validate } from '../../../middleware/validator.middleware';
import { UserRole } from '../../../shared/enums/role.enum';
import { ProductCategory } from '../../../shared/enums/productCategory.enum';
import { productController } from '../controllers/product.controller';

const productRouter = Router();

productRouter.use(authenticate);

productRouter.get('/', productController.list);
productRouter.get('/:id', productController.get);

productRouter.post(
  '/',
  authorize(UserRole.ADMIN),
  body('name').isString().trim().notEmpty().withMessage('El nombre es obligatorio'),
  body('category').optional().isIn(Object.values(ProductCategory)),
  body('price').isFloat({ min: 0 }).withMessage('Precio inválido'),
  body('stock').optional().isFloat({ min: 0 }).withMessage('Stock inválido'),
  body('minStock').optional().isFloat({ min: 0 }).withMessage('Stock mínimo inválido'),
  validate,
  productController.create,
);

productRouter.patch(
  '/:id',
  authorize(UserRole.ADMIN),
  body('name').optional().isString().trim().notEmpty().withMessage('El nombre es obligatorio'),
  body('category').optional().isIn(Object.values(ProductCategory)),
  body('price').optional().isFloat({ min: 0 }).withMessage('Precio inválido'),
  body('stock').optional().isFloat({ min: 0 }).withMessage('Stock inválido'),
  body('minStock').optional().isFloat({ min: 0 }).withMessage('Stock mínimo inválido'),
  validate,
  productController.update,
);
productRouter.delete('/:id', authorize(UserRole.ADMIN), productController.remove);

export { productRouter };
