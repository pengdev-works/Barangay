import { Router } from 'express';
import * as householdController from '../controllers/household.controller';
import { authenticate } from '../middlewares/auth';
import { enforceBarangayScope, requireRoles } from '../middlewares/rbac';
import { validate } from '../middlewares/validate';
import {
  addHouseholdMemberSchema,
  createHouseholdSchema,
  updateHouseholdSchema,
} from '../validators/household.validator';

const router = Router();

router.use(authenticate);
router.use(requireRoles('BARANGAY_CAPTAIN', 'BARANGAY_STAFF'));
router.use(enforceBarangayScope);

router.get('/', householdController.list);
router.post('/', validate({ body: createHouseholdSchema }), householdController.create);
router.get('/:id', householdController.getOne);
router.patch('/:id', validate({ body: updateHouseholdSchema }), householdController.update);
router.post('/:id/members', validate({ body: addHouseholdMemberSchema }), householdController.addMember);
router.delete('/:id/members/:memberId', householdController.removeMember);

export default router;
