import { Router } from 'express';
import * as userController from '../controllers/user.controller';
import { authenticate } from '../middlewares/auth';
import { requireRoles } from '../middlewares/rbac';
import { validate } from '../middlewares/validate';
import { createUserSchema, updateUserSchema, updateUserStatusSchema } from '../validators/user.validator';

const router = Router();

router.use(authenticate);

router.get('/', requireRoles('MUNICIPAL_ADMIN', 'BARANGAY_CAPTAIN', 'BARANGAY_STAFF'), userController.list);
router.post('/', requireRoles('MUNICIPAL_ADMIN'), validate({ body: createUserSchema }), userController.create);
router.patch('/:id', requireRoles('MUNICIPAL_ADMIN'), validate({ body: updateUserSchema }), userController.update);
router.patch(
  '/:id/status',
  requireRoles('MUNICIPAL_ADMIN'),
  validate({ body: updateUserStatusSchema }),
  userController.updateStatus
);

export default router;
