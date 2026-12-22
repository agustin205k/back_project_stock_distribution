import { Router } from 'express';
import { body, param, query } from 'express-validator';
import { authMiddleware } from '../../../middleware/auth.middleware';
import { roleMiddleware } from '../../../middleware/role.middleware';
import { validate } from '../../../middleware/validator.middleware';
import { transferAliasController } from '../controllers/transferAlias.controller';

const transferAliasRouter = Router();

transferAliasRouter.use(authMiddleware);

const DATE = /^\d{4}-\d{2}-\d{2}$/;

// El repartidor también cobra por transferencia: puede ver y agendar alias.
transferAliasRouter.get('/', roleMiddleware('admin', 'employee'), transferAliasController.list);

transferAliasRouter.post(
  '/',
  roleMiddleware('admin', 'employee'),
  body('alias')
    .isString()
    .bail()
    .trim()
    // Un alias (letras, números, punto y guion) o un CBU/CVU de 22 dígitos.
    .matches(/^[a-zA-Z0-9.-]{6,22}$/)
    .withMessage('El alias tiene entre 6 y 22 letras, números, puntos o guiones'),
  body('holder').optional().isString().trim().isLength({ max: 80 }).withMessage('Titular inválido'),
  validate,
  transferAliasController.create,
);

transferAliasRouter.get(
  '/income',
  roleMiddleware('admin'),
  query(['from', 'to']).isString().bail().matches(DATE).withMessage('La fecha tiene que ser AAAA-MM-DD'),
  validate,
  transferAliasController.income,
);

transferAliasRouter.post(
  '/:id/deactivate',
  roleMiddleware('admin'),
  param('id').isMongoId().withMessage('Id inválido'),
  validate,
  transferAliasController.deactivate,
);

export { transferAliasRouter };
