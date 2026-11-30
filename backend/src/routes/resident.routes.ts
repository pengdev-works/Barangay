import { Router } from 'express';
import * as residentController from '../controllers/resident.controller';
import { authenticate } from '../middlewares/auth';
import { enforceBarangayScope, requireRoles } from '../middlewares/rbac';
import { validate } from '../middlewares/validate';
import {
  archiveResidentSchema,
  createResidentSchema,
  updateResidentSchema,
  verifyResidentSchema,
} from '../validators/resident.validator';

const router = Router();

router.use(authenticate);
router.use(enforceBarangayScope);

router.get('/', requireRoles('BARANGAY_CAPTAIN', 'BARANGAY_STAFF'), residentController.list);
router.post(
  '/',
  requireRoles('BARANGAY_CAPTAIN', 'BARANGAY_STAFF'),
  validate({ body: createResidentSchema }),
  residentController.create
);
router.get('/:id', requireRoles('BARANGAY_CAPTAIN', 'BARANGAY_STAFF', 'RESIDENT'), residentController.getOne);
router.patch(
  '/:id',
  requireRoles('BARANGAY_CAPTAIN', 'BARANGAY_STAFF'),
  validate({ body: updateResidentSchema }),
  residentController.update
);
router.patch(
  '/:id/verify',
  requireRoles('BARANGAY_CAPTAIN', 'BARANGAY_STAFF'),
  validate({ body: verifyResidentSchema }),
  residentController.verify
);
router.patch(
  '/:id/archive',
  requireRoles('BARANGAY_CAPTAIN', 'BARANGAY_STAFF'),
  validate({ body: archiveResidentSchema }),
  residentController.archive
);

export default router;
