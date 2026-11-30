import { Router } from 'express';
import * as reportController from '../controllers/report.controller';
import { authenticate } from '../middlewares/auth';
import { enforceBarangayScope, requireRoles } from '../middlewares/rbac';

const router = Router();

router.use(authenticate);

router.get('/dashboard/municipal', requireRoles('MUNICIPAL_ADMIN'), reportController.municipalDashboard);
router.get(
  '/dashboard/barangay',
  requireRoles('BARANGAY_CAPTAIN', 'BARANGAY_STAFF'),
  enforceBarangayScope,
  reportController.barangayDashboard
);
router.get('/dashboard/resident', requireRoles('RESIDENT'), reportController.residentDashboard);

router.get(
  '/reports/summary',
  requireRoles('MUNICIPAL_ADMIN', 'BARANGAY_CAPTAIN', 'BARANGAY_STAFF'),
  enforceBarangayScope,
  reportController.reportSummary
);
router.get(
  '/reports/export.csv',
  requireRoles('MUNICIPAL_ADMIN', 'BARANGAY_CAPTAIN', 'BARANGAY_STAFF'),
  enforceBarangayScope,
  reportController.exportCsv
);
router.get(
  '/audit-logs',
  requireRoles('MUNICIPAL_ADMIN', 'BARANGAY_CAPTAIN', 'BARANGAY_STAFF'),
  reportController.auditLogs
);

export default router;
