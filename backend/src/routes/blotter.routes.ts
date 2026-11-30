import { Router } from 'express';
import * as blotterController from '../controllers/blotter.controller';
import { authenticate } from '../middlewares/auth';
import { enforceBarangayScope, requireRoles } from '../middlewares/rbac';
import { validate } from '../middlewares/validate';
import { createBlotterSchema, updateBlotterSchema } from '../validators/blotter.validator';

const router = Router();

// Strictly restricted to authorized barangay officials only (confidential records)
router.use(authenticate);
router.use(requireRoles('BARANGAY_CAPTAIN', 'BARANGAY_STAFF'));
router.use(enforceBarangayScope);

router.get('/', blotterController.list);
router.post('/', validate({ body: createBlotterSchema }), blotterController.create);
router.get('/:id', blotterController.getOne);
router.patch('/:id', validate({ body: updateBlotterSchema }), blotterController.update);

export default router;
