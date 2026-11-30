import { Router } from 'express';
import * as requestController from '../controllers/request.controller';
import { authenticate } from '../middlewares/auth';
import { enforceBarangayScope, requireRoles, requireVerifiedResident } from '../middlewares/rbac';
import { validate } from '../middlewares/validate';
import {
  createRequestSchema,
  decisionRequestSchema,
  prepareRequestSchema,
  releaseRequestSchema,
  reviewRequestSchema,
} from '../validators/request.validator';

const router = Router();

router.use(authenticate);
router.use(enforceBarangayScope);

router.get('/', requireRoles('BARANGAY_CAPTAIN', 'BARANGAY_STAFF', 'RESIDENT'), requestController.list);
router.post(
  '/',
  requireRoles('BARANGAY_CAPTAIN', 'BARANGAY_STAFF', 'RESIDENT'),
  requireVerifiedResident,
  validate({ body: createRequestSchema }),
  requestController.create
);
router.get('/:id', requireRoles('BARANGAY_CAPTAIN', 'BARANGAY_STAFF', 'RESIDENT'), requestController.getOne);

router.patch(
  '/:id/review',
  requireRoles('BARANGAY_CAPTAIN', 'BARANGAY_STAFF'),
  validate({ body: reviewRequestSchema }),
  requestController.review
);
router.patch(
  '/:id/decision',
  requireRoles('BARANGAY_CAPTAIN'),
  validate({ body: decisionRequestSchema }),
  requestController.decide
);
router.patch(
  '/:id/prepare',
  requireRoles('BARANGAY_CAPTAIN', 'BARANGAY_STAFF'),
  validate({ body: prepareRequestSchema }),
  requestController.prepare
);
router.patch(
  '/:id/release',
  requireRoles('BARANGAY_CAPTAIN', 'BARANGAY_STAFF'),
  validate({ body: releaseRequestSchema }),
  requestController.release
);

export default router;
