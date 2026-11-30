import { NextFunction, Request, Response } from 'express';
import { UserRole } from '@prisma/client';
import { ForbiddenError, UnauthorizedError } from '../helpers/errors';

export function requireRoles(...roles: UserRole[]) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    if (!req.user) {
      next(UnauthorizedError());
      return;
    }
    if (!roles.includes(req.user.role)) {
      next(ForbiddenError('Insufficient role permissions'));
      return;
    }
    next();
  };
}

/**
 * Ensures residents have completed barangay verification before accessing official records
 * or submitting certificate requests / complaints.
 */
export function requireVerifiedResident(req: Request, _res: Response, next: NextFunction): void {
  if (!req.user) {
    next(UnauthorizedError());
    return;
  }
  if (req.user.role === 'RESIDENT') {
    if (req.user.accountStatus !== 'ACTIVE' || !req.user.residentVerified) {
      next(
        ForbiddenError(
          'Your resident account is pending barangay verification. Please wait for barangay staff approval.'
        )
      );
      return;
    }
  }
  next();
}

/**
 * Enforces multi-barangay data isolation.
 * - MUNICIPAL_ADMIN: may optionally filter by query/body barangayId, or access municipality-wide (null).
 * - BARANGAY_CAPTAIN, BARANGAY_STAFF, RESIDENT: strictly locked to req.user.barangayId.
 *   Any client-supplied barangayId that differs is rejected with 403.
 */
export function enforceBarangayScope(req: Request, _res: Response, next: NextFunction): void {
  if (!req.user) {
    next(UnauthorizedError());
    return;
  }

  const requestedBarangayId =
    (typeof req.query.barangayId === 'string' && req.query.barangayId.trim()) ||
    (req.body && typeof req.body.barangayId === 'string' && req.body.barangayId.trim()) ||
    null;

  if (req.user.role === 'MUNICIPAL_ADMIN') {
    req.scopedBarangayId = requestedBarangayId;
    next();
    return;
  }

  if (!req.user.barangayId) {
    next(ForbiddenError('No barangay assigned to this account'));
    return;
  }

  if (requestedBarangayId && requestedBarangayId !== req.user.barangayId) {
    next(ForbiddenError('Cross-barangay access is strictly prohibited'));
    return;
  }

  req.scopedBarangayId = req.user.barangayId;
  next();
}
