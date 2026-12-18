import { Router } from 'express';
import { authorize } from '../../../middleware/authorize.middleware';
import { authenticate } from '../../../middleware/jwt.middleware';
import { UserRole } from '../../../shared/enums/role.enum';
import { reportController } from '../controllers/report.controller';

const reportRouter = Router();

reportRouter.use(authenticate, authorize(UserRole.ADMIN));

reportRouter.get('/daily', reportController.getDaily);

export { reportRouter };
