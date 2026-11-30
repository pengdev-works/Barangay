import { Router } from 'express';
import * as barangayController from '../controllers/barangay.controller';
import { authenticate } from '../middlewares/auth';
import { requireRoles } from '../middlewares/rbac';
import { validate } from '../middlewares/validate';
import {
  assignOfficialSchema,
  createBarangaySchema,
  updateBarangaySchema,
  updateBarangayStatusSchema,
} from '../validators/barangay.validator';

const router = Router();

// Public endpoint for registration dropdown (returns only active barangays' basic info)
router.get('/public', barangayController.getPublicList);

router.use(authenticate);

router.get('/', requireRoles('MUNICIPAL_ADMIN'), barangayController.list);
router.post('/', requireRoles('MUNICIPAL_ADMIN'), validate({ body: createBarangaySchema }), barangayController.create);
router.get('/:id', requireRoles('MUNICIPAL_ADMIN', 'BARANGAY_CAPTAIN', 'BARANGAY_STAFF'), barangayController.getOne);
router.patch(
  '/:id',
  requireRoles('MUNICIPAL_ADMIN', 'BARANGAY_CAPTAIN'),
  validate({ body: updateBarangaySchema }),
  barangayController.update
);
router.patch(
  '/:id/status',
  requireRoles('MUNICIPAL_ADMIN'),
  validate({ body: updateBarangayStatusSchema }),
  barangayController.updateStatus
);
router.post(
  '/:id/officials',
  requireRoles('MUNICIPAL_ADMIN'),
  validate({ body: assignOfficialSchema }),
  barangayController.assignOfficial
);

export default router;
