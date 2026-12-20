import { Router } from 'express';
import { body, param } from 'express-validator';
import { authorize } from '../../../middleware/authorize.middleware';
import { authenticate } from '../../../middleware/jwt.middleware';
import { validate } from '../../../middleware/validator.middleware';
import { UserRole } from '../../../shared/enums/role.enum';
import { inventoryController } from '../controllers/inventory.controller';

const inventoryRouter = Router();

inventoryRouter.use(authenticate);

const idParam = param('id').isMongoId().withMessage('Id inválido');
const unitsQuantity = body('quantity')
  .isInt({ min: 1 })
  .withMessage('La cantidad debe ser un entero mayor a 0');
const optionalReason = body('reason').optional().isString().trim();

inventoryRouter.get('/', inventoryController.list);

inventoryRouter.post(
  '/movements',
  authorize(UserRole.ADMIN),
  body('type').isIn(['ingreso', 'egreso', 'ajuste']).withMessage('Tipo inválido'),
  // Los envases tienen sus propias rutas (vacíos, llenado, camión); acá solo productos.
  body('articleType').equals('product').withMessage('Solo se mueven productos'),
  body('article').isMongoId().withMessage('Artículo inválido'),
  // Ingreso y egreso mueven al menos una unidad; el ajuste es el stock contado y puede ser 0.
  body('quantity')
    .isInt({ min: 0 })
    .withMessage('La cantidad debe ser un entero de 0 o más')
    .bail()
    .custom((value, { req }) => req.body.type === 'ajuste' || Number(value) >= 1)
    .withMessage('La cantidad debe ser mayor a 0'),
  optionalReason,
  validate,
  inventoryController.create,
);

// ---------- Insumos (agua / gas) ----------

inventoryRouter.get('/supplies', inventoryController.listSupplies);

inventoryRouter.post(
  '/supplies',
  authorize(UserRole.ADMIN),
  body('kind').isIn(['agua', 'gas']).withMessage('Insumo inválido'),
  body('name').optional().isString().trim(),
  body('stock').optional().isFloat({ min: 0 }).withMessage('Stock inválido'),
  body('minStock').optional().isFloat({ min: 0 }).withMessage('Stock mínimo inválido'),
  validate,
  inventoryController.createSupply,
);

inventoryRouter.patch(
  '/supplies/:id',
  authorize(UserRole.ADMIN),
  idParam,
  body('name').optional().isString().trim().notEmpty().withMessage('El nombre es obligatorio'),
  body('minStock').optional().isFloat({ min: 0 }).withMessage('Stock mínimo inválido'),
  validate,
  inventoryController.updateSupply,
);

inventoryRouter.post(
  '/supplies/:id/load',
  authorize(UserRole.ADMIN),
  idParam,
  body('quantity').isFloat({ gt: 0 }).withMessage('La cantidad debe ser mayor a 0'),
  optionalReason,
  validate,
  inventoryController.loadSupply,
);

// ---------- Envases: vacíos, llenado y camión ----------

inventoryRouter.post(
  '/containers/:id/empty',
  authorize(UserRole.ADMIN),
  idParam,
  unitsQuantity,
  optionalReason,
  validate,
  inventoryController.registerEmpty,
);

inventoryRouter.post(
  '/fillings',
  authorize(UserRole.ADMIN),
  body('container').isMongoId().withMessage('Envase inválido'),
  unitsQuantity,
  validate,
  inventoryController.fill,
);

inventoryRouter.post(
  '/containers/:id/truck',
  authorize(UserRole.ADMIN),
  idParam,
  body('action').isIn(['cargar', 'descargar']).withMessage('Acción inválida'),
  // Al descargar puede volver solo con vacíos, así que los llenos pueden ser 0.
  body('quantity').isInt({ min: 0 }).withMessage('La cantidad debe ser un entero de 0 o más'),
  body('empty')
    .optional()
    .isInt({ min: 0 })
    .withMessage('Los vacíos deben ser un entero de 0 o más'),
  validate,
  inventoryController.moveTruck,
);

export { inventoryRouter };
