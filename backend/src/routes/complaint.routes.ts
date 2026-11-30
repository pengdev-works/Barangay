import { Router } from 'express';
import * as complaintController from '../controllers/complaint.controller';
import { authenticate } from '../middlewares/auth';
import { enforceBarangayScope, requireRoles, requireVerifiedResident } from '../middlewares/rbac';
import { validate } from '../middlewares/validate';
import {
  assignComplaintSchema,
  createComplaintSchema,
  updateComplaintStatusSchema,
} from '../validators/complaint.validator';

const router = Router();

router.use(authenticate);
router.use(enforceBarangayScope);

router.get('/', requireRoles('BARANGAY_CAPTAIN', 'BARANGAY_STAFF', 'RESIDENT'), complaintController.list);
router.post(
  '/',
  requireRoles('RESIDENT'),
  requireVerifiedResident,
  validate({ body: createComplaintSchema }),
  complaintController.create
);
router.get('/:id', requireRoles('BARANGAY_CAPTAIN', 'BARANGAY_STAFF', 'RESIDENT'), complaintController.getOne);
router.patch(
  '/:id/assign',
  requireRoles('BARANGAY_CAPTAIN', 'BARANGAY_STAFF'),
  validate({ body: assignComplaintSchema }),
  complaintController.assign
);
router.patch(
  '/:id/status',
  requireRoles('BARANGAY_CAPTAIN', 'BARANGAY_STAFF'),
  validate({ body: updateComplaintStatusSchema }),
  complaintController.updateStatus
);

export default router;
