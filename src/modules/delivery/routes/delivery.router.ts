import { Router } from 'express';
import { body, param, query } from 'express-validator';
import { authorize } from '../../../middleware/authorize.middleware';
import { authenticate } from '../../../middleware/jwt.middleware';
import { validate } from '../../../middleware/validator.middleware';
import { DeliveryStatus } from '../../../shared/enums/deliveryStatus.enum';
import { StopStatus } from '../../../shared/enums/stopStatus.enum';
import { UserRole } from '../../../shared/enums/role.enum';
import { deliveryController } from '../controllers/delivery.controller';

const deliveryRouter = Router();

deliveryRouter.use(authenticate);

deliveryRouter.get('/', deliveryController.list);
deliveryRouter.get('/:id', deliveryController.get);

deliveryRouter.post(
  '/',
  authorize(UserRole.ADMIN),
  body('driver').optional().isMongoId().withMessage('Chofer inválido'),
  body('date').optional().isISO8601().withMessage('Fecha inválida'),
  validate,
  deliveryController.create,
);

deliveryRouter.patch(
  '/:id/status',
  authorize(UserRole.ADMIN, UserRole.REPARTIDOR),
  body('status').isIn(Object.values(DeliveryStatus)).withMessage('Estado inválido'),
  validate,
  deliveryController.updateStatus,
);

deliveryRouter.get('/:id/stops', deliveryController.listStops);

// Con `order` en el cuerpo, la parada sale del pedido: se valida y se toma su cliente.
deliveryRouter.post(
  '/:id/stops',
  (req, _res, next) => next(req.body?.order ? undefined : 'route'),
  authorize(UserRole.ADMIN),
  param('id').isMongoId().withMessage('Reparto inválido'),
  body('order').isMongoId().withMessage('Pedido inválido'),
  validate,
  deliveryController.addOrder,
);

deliveryRouter.post(
  '/:id/stops',
  authorize(UserRole.ADMIN, UserRole.REPARTIDOR),
  body('client').isMongoId().withMessage('Cliente inválido'),
  validate,
  deliveryController.createStop,
);

deliveryRouter.patch(
  '/stops/:id/status',
  authorize(UserRole.ADMIN, UserRole.REPARTIDOR),
  body('status').isIn(Object.values(StopStatus)).withMessage('Estado inválido'),
  validate,
  deliveryController.updateStopStatus,
);

deliveryRouter.get(
  '/:id/positions',
  query('limit').optional().isInt({ min: 1, max: 2000 }).withMessage('Límite inválido'),
  validate,
  deliveryController.listPositions,
);

deliveryRouter.get('/:id/previous-visits', deliveryController.listPreviousVisits);
deliveryRouter.get('/:id/client-orders', deliveryController.listClientOrders);

deliveryRouter.get(
  '/:id/positions/latest',
  authorize(UserRole.ADMIN),
  deliveryController.getLatestPosition,
);

deliveryRouter.post(
  '/:id/positions',
  authorize(UserRole.ADMIN, UserRole.REPARTIDOR),
  body('lat').isFloat({ min: -90, max: 90 }).withMessage('Latitud inválida'),
  body('lng').isFloat({ min: -180, max: 180 }).withMessage('Longitud inválida'),
  body('speed').optional({ nullable: true }).isFloat({ min: 0 }).withMessage('Velocidad inválida'),
  validate,
  deliveryController.addPosition,
);

export { deliveryRouter };
