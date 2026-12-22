import { Router } from 'express';
import { body, param } from 'express-validator';
import { authorize } from '../../../middleware/authorize.middleware';
import { authenticate } from '../../../middleware/jwt.middleware';
import { imageUpload } from '../../../middleware/upload.middleware';
import { validate } from '../../../middleware/validator.middleware';
import { UserRole } from '../../../shared/enums/role.enum';
import { ProductAsset } from '../../../shared/enums/productAsset.enum';
import { ProductCategory } from '../../../shared/enums/productCategory.enum';
import { productController } from '../controllers/product.controller';

const productRouter = Router();

productRouter.use(authenticate);

const idParam = param('id').isMongoId().withMessage('Id inválido');

/** Validaciones de los campos opcionales, compartidas entre alta y edición. */
const optionalFieldValidators = [
  body('category').optional().isIn(Object.values(ProductCategory)).withMessage('Categoría inválida'),
  body('cost').optional().isFloat({ min: 0 }).withMessage('Costo inválido').toFloat(),
  body('stock').optional().isInt({ min: 0 }).withMessage('Stock inválido').toInt(),
  body('minStock').optional().isInt({ min: 0 }).withMessage('Stock mínimo inválido').toInt(),
  body('container')
    .optional({ values: 'null' })
    .isMongoId()
    .withMessage('Envase inválido'),
  body('visibleInStore').optional().isBoolean().withMessage('Valor inválido').toBoolean(),
  body('active').optional().isBoolean().withMessage('Valor inválido').toBoolean(),
  // Vacío o null quita el dibujo.
  body('asset')
    .optional({ values: 'falsy' })
    .isIn(Object.values(ProductAsset))
    .withMessage('Dibujo inválido'),
];

productRouter.get('/', productController.list);
productRouter.get('/:id', idParam, validate, productController.get);

// Alta y edición aceptan JSON o multipart/form-data: los datos en el campo
// "data" (JSON) y una imagen opcional en "image".
productRouter.post(
  '/',
  authorize(UserRole.ADMIN),
  imageUpload(),
  body('name').isString().trim().notEmpty().withMessage('El nombre es obligatorio'),
  body('price').isFloat({ min: 0 }).withMessage('Precio inválido').toFloat(),
  ...optionalFieldValidators,
  validate,
  productController.create,
);

productRouter.patch(
  '/:id',
  authorize(UserRole.ADMIN),
  imageUpload(),
  idParam,
  body('name').optional().isString().trim().notEmpty().withMessage('El nombre es obligatorio'),
  body('price').optional().isFloat({ min: 0 }).withMessage('Precio inválido').toFloat(),
  ...optionalFieldValidators,
  body('removeImage').optional().isBoolean({ strict: true }).withMessage('Valor inválido'),
  validate,
  productController.update,
);

productRouter.patch(
  '/:id/price',
  authorize(UserRole.ADMIN),
  idParam,
  body('price').isFloat({ min: 0 }).withMessage('Precio inválido').toFloat(),
  validate,
  productController.updatePrice,
);

productRouter.delete('/:id', authorize(UserRole.ADMIN), idParam, validate, productController.remove);

export { productRouter };
