import bcrypt from 'bcryptjs';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

/**
 * Optional Development & Testing Seed Script.
 * Uses clearly labeled fictional sample barangays and accounts.
 * Replace with official barangay data supplied by the Municipal Administrator in production.
 */
async function main() {
  const passwordHash = await bcrypt.hash('password123', 12);

  // 1. Municipal Administrator
  await prisma.user.upsert({
    where: { email: 'admin@gmail.com' },
    update: { passwordHash },
    create: {
      email: 'admin@gmail.com',
      passwordHash,
      firstName: 'Municipal',
      lastName: 'Administrator',
      role: 'MUNICIPAL_ADMIN',
      accountStatus: 'ACTIVE',
    },
  });

  // 2. Fictional Sample Barangays for local testing
  const brgyAlpha = await prisma.barangay.upsert({
    where: { code: 'SAMPLE-01' },
    update: {},
    create: {
      code: 'SAMPLE-01',
      name: 'Sample Barangay Alpha (Dev Only)',
      address: 'Sample Hall Alpha, La Paz, Abra',
      contactEmail: 'alpha@lapaz-demo.local',
      contactPhone: '0900-000-0001',
      status: 'ACTIVE',
    },
  });

  const brgyBeta = await prisma.barangay.upsert({
    where: { code: 'SAMPLE-02' },
    update: {},
    create: {
      code: 'SAMPLE-02',
      name: 'Sample Barangay Beta (Dev Only)',
      address: 'Sample Hall Beta, La Paz, Abra',
      contactEmail: 'beta@lapaz-demo.local',
      contactPhone: '0900-000-0002',
      status: 'ACTIVE',
    },
  });

  // 3. Default Document Types per Sample Barangay
  for (const brgy of [brgyAlpha, brgyBeta]) {
    const types = [
      { code: 'BRGY_CLEARANCE', name: 'Barangay Clearance', fee: 50, templateKey: 'BARANGAY_CLEARANCE' },
      { code: 'CERT_RESIDENCY', name: 'Certificate of Residency', fee: 50, templateKey: 'CERTIFICATE_OF_RESIDENCY' },
      { code: 'CERT_INDIGENCY', name: 'Certificate of Indigency', fee: 0, templateKey: 'CERTIFICATE_OF_INDIGENCY' },
    ];
    for (const t of types) {
      await prisma.documentType.upsert({
        where: { barangayId_code: { barangayId: brgy.id, code: t.code } },
        update: {},
        create: { barangayId: brgy.id, ...t },
      });
    }
  }

  // 4. Sample Officials
  await prisma.user.upsert({
    where: { email: 'captain.alpha@lapaz-demo.local' },
    update: { passwordHash },
    create: {
      email: 'captain.alpha@lapaz-demo.local',
      passwordHash,
      firstName: 'Juan',
      lastName: 'Dela Cruz',
      role: 'BARANGAY_CAPTAIN',
      barangayId: brgyAlpha.id,
      accountStatus: 'ACTIVE',
    },
  });

  await prisma.user.upsert({
    where: { email: 'staff.alpha@lapaz-demo.local' },
    update: { passwordHash },
    create: {
      email: 'staff.alpha@lapaz-demo.local',
      passwordHash,
      firstName: 'Maria',
      lastName: 'Santos',
      role: 'BARANGAY_STAFF',
      barangayId: brgyAlpha.id,
      accountStatus: 'ACTIVE',
    },
  });

  console.log('Development seed completed.');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
