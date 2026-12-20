import { Router } from 'express';
import { authenticate } from '../../../middleware/jwt.middleware';
import { departmentController } from '../controllers/department.controller';

const departmentRouter = Router();

departmentRouter.use(authenticate);

departmentRouter.get('/', departmentController.list);
departmentRouter.get('/municipalities', departmentController.listMunicipalities);

export { departmentRouter };
