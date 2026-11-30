import { Router } from 'express';
import * as documentTypeController from '../controllers/documentType.controller';
import { authenticate } from '../middlewares/auth';
import { enforceBarangayScope, requireRoles } from '../middlewares/rbac';
import { validate } from '../middlewares/validate';
import { createDocumentTypeSchema, updateDocumentTypeSchema } from '../validators/documentType.validator';

const router = Router();

router.use(authenticate);
router.use(enforceBarangayScope);

router.get('/', requireRoles('BARANGAY_CAPTAIN', 'BARANGAY_STAFF', 'RESIDENT'), documentTypeController.list);
router.post(
  '/',
  requireRoles('BARANGAY_CAPTAIN', 'BARANGAY_STAFF'),
  validate({ body: createDocumentTypeSchema }),
  documentTypeController.create
);
router.patch(
  '/:id',
  requireRoles('BARANGAY_CAPTAIN', 'BARANGAY_STAFF'),
  validate({ body: updateDocumentTypeSchema }),
  documentTypeController.update
);

export default router;
