import { Router } from 'express';
import * as announcementController from '../controllers/announcement.controller';
import { authenticate } from '../middlewares/auth';
import { requireRoles } from '../middlewares/rbac';
import { validate } from '../middlewares/validate';
import { createAnnouncementSchema, updateAnnouncementSchema } from '../validators/announcement.validator';

const router = Router();

router.use(authenticate);

router.get('/', announcementController.list);
router.post(
  '/',
  requireRoles('MUNICIPAL_ADMIN', 'BARANGAY_CAPTAIN', 'BARANGAY_STAFF'),
  validate({ body: createAnnouncementSchema }),
  announcementController.create
);
router.patch(
  '/:id',
  requireRoles('MUNICIPAL_ADMIN', 'BARANGAY_CAPTAIN', 'BARANGAY_STAFF'),
  validate({ body: updateAnnouncementSchema }),
  announcementController.update
);
router.delete(
  '/:id',
  requireRoles('MUNICIPAL_ADMIN', 'BARANGAY_CAPTAIN', 'BARANGAY_STAFF'),
  announcementController.remove
);

export default router;
