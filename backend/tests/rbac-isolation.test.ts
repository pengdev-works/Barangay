import { describe, it, expect, vi, beforeEach } from 'vitest';
import request from 'supertest';
import { signAccessToken } from '../src/helpers/jwt';

// Mock PrismaClient so authorization & multi-barangay isolation tests run deterministically without a live DB
const mockUserFindUnique = vi.fn();
const mockResidentFindUnique = vi.fn();
const mockResidentFindMany = vi.fn();
const mockResidentCount = vi.fn();
const mockRequestFindUnique = vi.fn();
const mockBlotterFindUnique = vi.fn();

vi.mock('../src/config/prisma', () => ({
  prisma: {
    user: { findUnique: (...args: unknown[]) => mockUserFindUnique(...args) },
    resident: {
      findUnique: (...args: unknown[]) => mockResidentFindUnique(...args),
      findMany: (...args: unknown[]) => mockResidentFindMany(...args),
      count: (...args: unknown[]) => mockResidentCount(...args),
    },
    certificateRequest: {
      findUnique: (...args: unknown[]) => mockRequestFindUnique(...args),
    },
    blotterRecord: {
      findUnique: (...args: unknown[]) => mockBlotterFindUnique(...args),
    },
    $connect: vi.fn(),
  },
}));

import app from '../src/app';

const BRGY_A = '11111111-1111-4111-8111-111111111111';
const BRGY_B = '22222222-2222-4222-8222-222222222222';

describe('La Paz BMIS — API, RBAC, and Multi-Barangay Isolation Tests', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('GET /api/v1/health returns 200 OK', async () => {
    const res = await request(app).get('/api/v1/health');
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.service).toBe('La Paz BMIS API');
  });

  it('rejects unauthenticated access to protected routes with 401', async () => {
    const res = await request(app).get('/api/v1/residents');
    expect(res.status).toBe(401);
    expect(res.body.success).toBe(false);
  });

  it('blocks Barangay A staff from querying Barangay B via barangayId query param (403)', async () => {
    const token = signAccessToken({ sub: 'staff-a', role: 'BARANGAY_STAFF', barangayId: BRGY_A });
    mockUserFindUnique.mockResolvedValue({
      id: 'staff-a',
      email: 'staff.a@lapaz-demo.local',
      firstName: 'Staff',
      lastName: 'Alpha',
      role: 'BARANGAY_STAFF',
      barangayId: BRGY_A,
      accountStatus: 'ACTIVE',
      resident: null,
    });

    const res = await request(app)
      .get(`/api/v1/residents?barangayId=${BRGY_B}`)
      .set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(403);
    expect(res.body.error.message).toContain('Cross-barangay access');
  });

  it('blocks Barangay A official from reading a Barangay B resident record by ID (403)', async () => {
    const token = signAccessToken({ sub: 'captain-a', role: 'BARANGAY_CAPTAIN', barangayId: BRGY_A });
    mockUserFindUnique.mockResolvedValue({
      id: 'captain-a',
      email: 'captain.a@lapaz-demo.local',
      firstName: 'Captain',
      lastName: 'Alpha',
      role: 'BARANGAY_CAPTAIN',
      barangayId: BRGY_A,
      accountStatus: 'ACTIVE',
      resident: null,
    });
    mockResidentFindUnique.mockResolvedValue({
      id: 'res-b-1',
      barangayId: BRGY_B,
      firstName: 'Pedro',
      lastName: 'Beta',
    });

    const res = await request(app)
      .get('/api/v1/residents/res-b-1')
      .set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(403);
    expect(res.body.error.message).toContain('another barangay');
  });

  it('blocks Barangay A staff from accessing Barangay B blotter record (403)', async () => {
    const token = signAccessToken({ sub: 'staff-a', role: 'BARANGAY_STAFF', barangayId: BRGY_A });
    mockUserFindUnique.mockResolvedValue({
      id: 'staff-a',
      email: 'staff.a@lapaz-demo.local',
      firstName: 'Staff',
      lastName: 'Alpha',
      role: 'BARANGAY_STAFF',
      barangayId: BRGY_A,
      accountStatus: 'ACTIVE',
      resident: null,
    });
    mockBlotterFindUnique.mockResolvedValue({
      id: 'blotter-b-1',
      barangayId: BRGY_B,
      caseNumber: 'BLT-20260101-XYZ',
    });

    const res = await request(app)
      .get('/api/v1/blotter/blotter-b-1')
      .set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(403);
  });

  it('prevents Residents and Municipal Admin from accessing confidential blotter records (403)', async () => {
    const residentToken = signAccessToken({ sub: 'res-1', role: 'RESIDENT', barangayId: BRGY_A });
    mockUserFindUnique.mockResolvedValue({
      id: 'res-1',
      email: 'res1@lapaz-demo.local',
      firstName: 'Res',
      lastName: 'One',
      role: 'RESIDENT',
      barangayId: BRGY_A,
      accountStatus: 'ACTIVE',
      resident: { id: 'res-rec-1', verificationStatus: 'VERIFIED' },
    });

    const resResident = await request(app)
      .get('/api/v1/blotter')
      .set('Authorization', `Bearer ${residentToken}`);
    expect(resResident.status).toBe(403);

    const adminToken = signAccessToken({ sub: 'admin-1', role: 'MUNICIPAL_ADMIN', barangayId: null });
    mockUserFindUnique.mockResolvedValue({
      id: 'admin-1',
      email: 'admin@lapaz-demo.local',
      firstName: 'Municipal',
      lastName: 'Admin',
      role: 'MUNICIPAL_ADMIN',
      barangayId: null,
      accountStatus: 'ACTIVE',
      resident: null,
    });

    const resAdmin = await request(app)
      .get('/api/v1/blotter')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(resAdmin.status).toBe(403);
  });

  it('prevents Barangay Staff from approving certificate requests (only Barangay Captain may decide)', async () => {
    const staffToken = signAccessToken({ sub: 'staff-a', role: 'BARANGAY_STAFF', barangayId: BRGY_A });
    mockUserFindUnique.mockResolvedValue({
      id: 'staff-a',
      email: 'staff.a@lapaz-demo.local',
      firstName: 'Staff',
      lastName: 'Alpha',
      role: 'BARANGAY_STAFF',
      barangayId: BRGY_A,
      accountStatus: 'ACTIVE',
      resident: null,
    });

    const res = await request(app)
      .patch('/api/v1/requests/33333333-3333-4333-8333-333333333333/decision')
      .set('Authorization', `Bearer ${staffToken}`)
      .send({ decision: 'APPROVED' });

    expect(res.status).toBe(403);
  });

  it('blocks unverified residents from submitting certificate requests (403)', async () => {
    const token = signAccessToken({ sub: 'res-unverified', role: 'RESIDENT', barangayId: BRGY_A });
    mockUserFindUnique.mockResolvedValue({
      id: 'res-unverified',
      email: 'pending@lapaz-demo.local',
      firstName: 'Pending',
      lastName: 'Resident',
      role: 'RESIDENT',
      barangayId: BRGY_A,
      accountStatus: 'PENDING_VERIFICATION',
      resident: { id: 'res-rec-pending', verificationStatus: 'PENDING' },
    });

    const res = await request(app)
      .post('/api/v1/requests')
      .set('Authorization', `Bearer ${token}`)
      .send({
        documentTypeId: '44444444-4444-4444-8444-444444444444',
        purpose: 'Employment',
      });

    expect(res.status).toBe(403);
    expect(res.body.error.message).toContain('pending barangay verification');
  });
});
