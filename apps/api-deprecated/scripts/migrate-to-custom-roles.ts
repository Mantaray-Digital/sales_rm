import { PrismaClient } from '@prisma/client';
import { DEFAULT_ROLES } from '../src/permissions/permissions.constants';

const prisma = new PrismaClient();

async function main() {
  console.log('Starting role migration...');

  const organizations = await prisma.organization.findMany();
  console.log(`Found ${organizations.length} organizations to migrate`);

  for (const org of organizations) {
    console.log(`\nMigrating organization: ${org.name} (${org.id})`);

    // Create default roles for this organization
    const roles: Record<string, string> = {};

    for (const [key, roleData] of Object.entries(DEFAULT_ROLES)) {
      const existingRole = await prisma.role.findUnique({
        where: { organizationId_name: { organizationId: org.id, name: roleData.name } },
      });

      if (existingRole) {
        roles[key] = existingRole.id;
        console.log(`  Role "${roleData.name}" already exists`);
        continue;
      }

      const role = await prisma.role.create({
        data: {
          organizationId: org.id,
          name: roleData.name,
          description: roleData.description,
          isDefault: key === 'REP',
          permissions: {
            create: roleData.permissions.map((p) => ({
              permission: p.permission,
              scope: p.scope,
            })),
          },
        },
      });
      roles[key] = role.id;
      console.log(`  Created role "${roleData.name}" with ${roleData.permissions.length} permissions`);
    }

    // Find first admin user to mark as owner
    const firstAdmin = await prisma.user.findFirst({
      where: { organizationId: org.id, role: 'ADMIN', deletedAt: null },
      orderBy: { createdAt: 'asc' },
    });

    if (firstAdmin) {
      await prisma.user.update({
        where: { id: firstAdmin.id },
        data: { isOwner: true },
      });
      console.log(`  Marked ${firstAdmin.email} as owner`);
    }

    // Migrate users to custom roles
    const users = await prisma.user.findMany({
      where: { organizationId: org.id, deletedAt: null },
    });

    for (const user of users) {
      const customRoleId = roles[user.role];
      if (customRoleId) {
        await prisma.user.update({
          where: { id: user.id },
          data: { customRoleId },
        });
      }
    }
    console.log(`  Migrated ${users.length} users to custom roles`);
  }

  console.log('\nMigration complete!');
}

main()
  .catch((e) => {
    console.error('Migration failed:', e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
