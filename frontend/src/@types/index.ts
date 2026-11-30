export type UserRole =
  | 'MUNICIPAL_ADMIN'
  | 'BARANGAY_CAPTAIN'
  | 'BARANGAY_STAFF'
  | 'RESIDENT';

export type AccountStatus = 'PENDING_VERIFICATION' | 'ACTIVE' | 'SUSPENDED';

export type BarangayStatus = 'ACTIVE' | 'INACTIVE';

export interface Barangay {
  id: string;
  code: string;
  name: string;
  address: string;
  contactEmail?: string | null;
  contactPhone?: string | null;
  status: BarangayStatus;
  settings?: Record<string, unknown> | null;
  createdAt?: string;
  _count?: {
    residents: number;
    households: number;
    certificateRequests: number;
    users?: number;
  };
}

export interface User {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  avatarUrl?: string | null;
  signatureUrl?: string | null;
  role: UserRole;
  barangayId: string | null;
  accountStatus: AccountStatus;
  barangay?: {
    id: string;
    name: string;
    code: string;
    status: BarangayStatus;
  } | null;
  resident?: {
    id: string;
    verificationStatus: 'PENDING' | 'VERIFIED' | 'REJECTED';
    residentCode: string;
  } | null;
}

export interface PaginationMeta {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface ApiResponse<T> {
  success: boolean;
  data: T;
  message?: string;
  meta?: PaginationMeta;
}
