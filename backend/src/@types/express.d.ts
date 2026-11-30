import { UserRole, AccountStatus } from '@prisma/client';

export interface AuthenticatedUser {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  role: UserRole;
  barangayId: string | null;
  accountStatus: AccountStatus;
  residentId?: string | null;
  residentVerified?: boolean;
}

declare global {
  namespace Express {
    interface Request {
      user?: AuthenticatedUser;
      scopedBarangayId?: string | null;
    }
  }
}
