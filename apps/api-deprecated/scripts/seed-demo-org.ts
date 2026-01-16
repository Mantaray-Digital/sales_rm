import { PrismaClient } from '@prisma/client';
import * as bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  const email = 'admin@demo.com';
  const password = 'demo123';
  const orgName = 'Demo Organization';

  console.log('Creating demo organization and admin user...');

  // Check if user already exists
  const existingUser = await prisma.user.findUnique({
    where: { email },
  });

  if (existingUser) {
    console.log(`User ${email} already exists. Deleting and recreating...`);
    // Delete the org (cascades to user)
    await prisma.organization.delete({
      where: { id: existingUser.organizationId },
    });
  }

  // Create organization
  const org = await prisma.organization.create({
    data: {
      name: orgName,
      timezone: 'UTC',
      currency: 'USD',
      dateFormat: 'MM/DD/YYYY',
      plan: 'PRO',
      status: 'ACTIVE',
      userLimit: 10,
    },
  });

  console.log(`Created organization: ${org.name} (${org.id})`);

  // Hash password
  const passwordHash = await bcrypt.hash(password, 10);

  // Create admin user
  const admin = await prisma.user.create({
    data: {
      organizationId: org.id,
      email,
      passwordHash,
      name: 'Demo Admin',
      role: 'ADMIN',
    },
  });

  console.log(`Created admin user: ${admin.email} (${admin.id})`);

  // Create default deal stages
  const stages = await Promise.all([
    prisma.dealStage.create({
      data: {
        organizationId: org.id,
        name: 'Lead',
        probability: 10,
        order: 1,
        color: '#ef4444',
        isDefault: true,
      },
    }),
    prisma.dealStage.create({
      data: {
        organizationId: org.id,
        name: 'Qualified',
        probability: 25,
        order: 2,
        color: '#f59e0b',
      },
    }),
    prisma.dealStage.create({
      data: {
        organizationId: org.id,
        name: 'Proposal',
        probability: 50,
        order: 3,
        color: '#3b82f6',
      },
    }),
    prisma.dealStage.create({
      data: {
        organizationId: org.id,
        name: 'Negotiation',
        probability: 75,
        order: 4,
        color: '#10b981',
      },
    }),
    prisma.dealStage.create({
      data: {
        organizationId: org.id,
        name: 'Closed Won',
        probability: 100,
        order: 5,
        color: '#22c55e',
      },
    }),
    prisma.dealStage.create({
      data: {
        organizationId: org.id,
        name: 'Closed Lost',
        probability: 0,
        order: 6,
        color: '#6b7280',
      },
    }),
  ]);

  console.log(`Created ${stages.length} deal stages`);

  console.log('\n========================================');
  console.log('Demo Organization Created Successfully!');
  console.log('========================================');
  console.log(`Email:    ${email}`);
  console.log(`Password: ${password}`);
  console.log(`Org:      ${orgName}`);
  console.log('========================================\n');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
