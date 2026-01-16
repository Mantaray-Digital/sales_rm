import { PrismaClient } from '@prisma/client';
import * as bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  const email = 'presentation@mantaray.digital';
  const password = 'test1234';
  const orgName = 'Mantaray Digital Demo';

  console.log('🌱 Seeding presentation demo data...');

  // Check if user already exists
  const existingUser = await prisma.user.findUnique({
    where: { email },
  });

  let orgId: string;
  let userId: string;

  if (existingUser) {
    console.log(`User ${email} already exists. Cleaning up...`);
    // Delete all related data first due to foreign keys
    await prisma.activity.deleteMany({
      where: { organizationId: existingUser.organizationId },
    });
    await prisma.task.deleteMany({
      where: { organizationId: existingUser.organizationId },
    });
    await prisma.deal.deleteMany({
      where: { organizationId: existingUser.organizationId },
    });
    await prisma.contact.deleteMany({
      where: { organizationId: existingUser.organizationId },
    });
    await prisma.account.deleteMany({
      where: { organizationId: existingUser.organizationId },
    });
    await prisma.dealStage.deleteMany({
      where: { organizationId: existingUser.organizationId },
    });
    await prisma.tag.deleteMany({
      where: { organizationId: existingUser.organizationId },
    });
    await prisma.leadSource.deleteMany({
      where: { organizationId: existingUser.organizationId },
    });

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
  orgId = org.id;
  console.log(`✓ Created organization: ${org.name}`);

  // Hash password
  const passwordHash = await bcrypt.hash(password, 10);

  // Create admin user
  const admin = await prisma.user.create({
    data: {
      organizationId: org.id,
      email,
      passwordHash,
      name: 'Presentation Demo',
      role: 'ADMIN',
    },
  });
  userId = admin.id;
  console.log(`✓ Created admin user: ${admin.email}`);

  // Create deal stages
  console.log('\n📊 Creating deal stages...');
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
  console.log(`✓ Created ${stages.length} deal stages`);

  // Create lead sources
  console.log('\n📈 Creating lead sources...');
  const leadSources = await Promise.all([
    prisma.leadSource.create({
      data: { organizationId: org.id, name: 'Website', type: 'website' },
    }),
    prisma.leadSource.create({
      data: { organizationId: org.id, name: 'Referral', type: 'referral' },
    }),
    prisma.leadSource.create({
      data: { organizationId: org.id, name: 'LinkedIn', type: 'cold_outreach' },
    }),
    prisma.leadSource.create({
      data: { organizationId: org.id, name: 'Cold Call', type: 'cold_outreach' },
    }),
    prisma.leadSource.create({
      data: { organizationId: org.id, name: 'Trade Show', type: 'trade_show' },
    }),
    prisma.leadSource.create({
      data: { organizationId: org.id, name: 'Google Ads', type: 'other' },
    }),
  ]);
  console.log(`✓ Created ${leadSources.length} lead sources`);

  // Create tags
  console.log('\n🏷️  Creating tags...');
  const tags = await Promise.all([
    prisma.tag.create({
      data: { organizationId: org.id, name: 'VIP', color: '#ef4444' },
    }),
    prisma.tag.create({
      data: { organizationId: org.id, name: 'Enterprise', color: '#8b5cf6' },
    }),
    prisma.tag.create({
      data: { organizationId: org.id, name: 'Startup', color: '#10b981' },
    }),
    prisma.tag.create({
      data: { organizationId: org.id, name: 'High Priority', color: '#f59e0b' },
    }),
    prisma.tag.create({
      data: { organizationId: org.id, name: 'Follow Up', color: '#3b82f6' },
    }),
    prisma.tag.create({
      data: { organizationId: org.id, name: 'Decision Maker', color: '#ec4899' },
    }),
  ]);
  console.log(`✓ Created ${tags.length} tags`);

  // Create contacts
  console.log('\n👥 Creating contacts...');
  const contacts = await Promise.all([
    prisma.contact.create({
      data: {
        organizationId: org.id,
        ownerId: userId,
        name: 'Sarah Chen',
        email: 'sarah.chen@acmecorp.com',
        phone: '+1 (555) 123-4567',
        status: 'CLIENT',
        title: 'CTO',
        createdBy: userId,
        updatedBy: userId,
      },
    }),
    prisma.contact.create({
      data: {
        organizationId: org.id,
        ownerId: userId,
        name: 'James Wilson',
        email: 'j.wilson@techstart.io',
        phone: '+1 (555) 234-5678',
        status: 'PROSPECT',
        title: 'VP of Engineering',
        createdBy: userId,
        updatedBy: userId,
      },
    }),
    prisma.contact.create({
      data: {
        organizationId: org.id,
        ownerId: userId,
        name: 'Maria Rodriguez',
        email: 'maria.r@globalsolutions.ltd',
        phone: '+1 (555) 345-6789',
        status: 'PROSPECT',
        title: 'Head of Operations',
        createdBy: userId,
        updatedBy: userId,
      },
    }),
    prisma.contact.create({
      data: {
        organizationId: org.id,
        ownerId: userId,
        name: 'David Kim',
        email: 'david.kim@innovate.tech',
        phone: '+1 (555) 456-7890',
        status: 'LEAD',
        title: 'CEO',
        createdBy: userId,
        updatedBy: userId,
      },
    }),
    prisma.contact.create({
      data: {
        organizationId: org.id,
        ownerId: userId,
        name: 'Emily Johnson',
        email: 'emily.j@fastgrowth.co',
        phone: '+1 (555) 567-8901',
        status: 'PROSPECT',
        title: 'Sales Director',
        createdBy: userId,
        updatedBy: userId,
      },
    }),
  ]);
  console.log(`✓ Created ${contacts.length} contacts`);

  // Create accounts
  console.log('\n🏢 Creating accounts...');
  const accounts = await Promise.all([
    prisma.account.create({
      data: {
        organizationId: org.id,
        ownerId: userId,
        name: 'Acme Corp',
        website: 'https://acmecorp.com',
        industry: 'Technology',
        employeeCount: 250,
        annualRevenue: 50000000,
        createdBy: userId,
        updatedBy: userId,
      },
    }),
    prisma.account.create({
      data: {
        organizationId: org.id,
        ownerId: userId,
        name: 'TechStart Inc',
        website: 'https://techstart.io',
        industry: 'SaaS',
        employeeCount: 50,
        annualRevenue: 5000000,
        createdBy: userId,
        updatedBy: userId,
      },
    }),
    prisma.account.create({
      data: {
        organizationId: org.id,
        ownerId: userId,
        name: 'Global Solutions Ltd',
        website: 'https://globalsolutions.ltd',
        industry: 'Consulting',
        employeeCount: 150,
        annualRevenue: 20000000,
        createdBy: userId,
        updatedBy: userId,
      },
    }),
    prisma.account.create({
      data: {
        organizationId: org.id,
        ownerId: userId,
        name: 'InnovateTech',
        website: 'https://innovate.tech',
        industry: 'Technology',
        employeeCount: 30,
        annualRevenue: 2000000,
        createdBy: userId,
        updatedBy: userId,
      },
    }),
    prisma.account.create({
      data: {
        organizationId: org.id,
        ownerId: userId,
        name: 'FastGrowth Co',
        website: 'https://fastgrowth.co',
        industry: 'E-commerce',
        employeeCount: 100,
        annualRevenue: 10000000,
        createdBy: userId,
        updatedBy: userId,
      },
    }),
  ]);
  console.log(`✓ Created ${accounts.length} accounts`);

  // Create deals
  console.log('\n💰 Creating deals...');
  const deals = await Promise.all([
    prisma.deal.create({
      data: {
        organizationId: org.id,
        ownerId: userId,
        contactId: contacts[0].id,
        accountId: accounts[0].id,
        stageId: stages[3].id, // Negotiation
        name: 'Enterprise Software Platform',
        description: 'Full-featured CRM implementation for Acme Corp',
        value: 45000,
        probability: 75,
        weightedValue: 33750,
        expectedCloseDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
        status: 'OPEN',
        temperature: 'HOT',
        priority: 'HIGH',
        createdBy: userId,
        updatedBy: userId,
        lastActivityAt: new Date(),
      },
    }),
    prisma.deal.create({
      data: {
        organizationId: org.id,
        ownerId: userId,
        contactId: contacts[1].id,
        accountId: accounts[1].id,
        stageId: stages[2].id, // Proposal
        name: 'SaaS Annual Subscription',
        description: 'Annual SaaS subscription with premium features',
        value: 28000,
        probability: 50,
        weightedValue: 14000,
        expectedCloseDate: new Date(Date.now() + 45 * 24 * 60 * 60 * 1000),
        status: 'OPEN',
        temperature: 'WARM',
        priority: 'MEDIUM',
        createdBy: userId,
        updatedBy: userId,
        lastActivityAt: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000),
      },
    }),
    prisma.deal.create({
      data: {
        organizationId: org.id,
        ownerId: userId,
        contactId: contacts[2].id,
        accountId: accounts[2].id,
        stageId: stages[1].id, // Qualified
        name: 'Digital Transformation Project',
        description: 'Complete digital transformation consulting engagement',
        value: 62000,
        probability: 25,
        weightedValue: 15500,
        expectedCloseDate: new Date(Date.now() + 60 * 24 * 60 * 60 * 1000),
        status: 'OPEN',
        temperature: 'WARM',
        priority: 'HIGH',
        createdBy: userId,
        updatedBy: userId,
        lastActivityAt: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000),
      },
    }),
    prisma.deal.create({
      data: {
        organizationId: org.id,
        ownerId: userId,
        contactId: contacts[3].id,
        accountId: accounts[3].id,
        stageId: stages[0].id, // Lead
        name: 'CRM Integration',
        description: 'Custom CRM integration with existing systems',
        value: 15000,
        probability: 10,
        weightedValue: 1500,
        expectedCloseDate: new Date(Date.now() + 90 * 24 * 60 * 60 * 1000),
        status: 'OPEN',
        temperature: 'COLD',
        priority: 'LOW',
        createdBy: userId,
        updatedBy: userId,
        lastActivityAt: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000),
      },
    }),
    prisma.deal.create({
      data: {
        organizationId: org.id,
        ownerId: userId,
        contactId: contacts[4].id,
        accountId: accounts[4].id,
        stageId: stages[2].id, // Proposal
        name: 'Marketing Automation Suite',
        description: 'Complete marketing automation platform',
        value: 35000,
        probability: 50,
        weightedValue: 17500,
        expectedCloseDate: new Date(Date.now() + 40 * 24 * 60 * 60 * 1000),
        status: 'OPEN',
        temperature: 'WARM',
        priority: 'MEDIUM',
        createdBy: userId,
        updatedBy: userId,
        lastActivityAt: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000),
      },
    }),
  ]);
  console.log(`✓ Created ${deals.length} deals`);

  // Create tasks
  console.log('\n✅ Creating tasks...');
  await Promise.all([
    prisma.task.create({
      data: {
        organizationId: org.id,
        assigneeId: userId,
        createdById: userId,
        dealId: deals[0].id,
        title: 'Follow up with Acme Corp on contract terms',
        description: 'Discuss final pricing and payment schedule',
        dueDate: new Date(Date.now() + 3 * 24 * 60 * 60 * 1000),
        priority: 'HIGH',
        status: 'TODO',
      },
    }),
    prisma.task.create({
      data: {
        organizationId: org.id,
        assigneeId: userId,
        createdById: userId,
        dealId: deals[1].id,
        title: 'Send proposal to TechStart Inc',
        description: 'Include implementation timeline and SLAs',
        dueDate: new Date(Date.now() + 2 * 24 * 60 * 60 * 1000),
        priority: 'HIGH',
        status: 'TODO',
      },
    }),
    prisma.task.create({
      data: {
        organizationId: org.id,
        assigneeId: userId,
        createdById: userId,
        dealId: deals[2].id,
        title: 'Schedule demo with Global Solutions',
        description: 'Product walkthrough for stakeholders',
        dueDate: new Date(Date.now() + 5 * 24 * 60 * 60 * 1000),
        priority: 'MEDIUM',
        status: 'TODO',
      },
    }),
    prisma.task.create({
      data: {
        organizationId: org.id,
        assigneeId: userId,
        createdById: userId,
        dealId: deals[3].id,
        title: 'Research InnovateTech tech stack',
        description: 'Prepare technical assessment',
        dueDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
        priority: 'LOW',
        status: 'TODO',
      },
    }),
    prisma.task.create({
      data: {
        organizationId: org.id,
        assigneeId: userId,
        createdById: userId,
        dealId: deals[4].id,
        title: 'Prepare marketing automation demo',
        description: 'Set up sandbox environment',
        dueDate: new Date(Date.now() + 4 * 24 * 60 * 60 * 1000),
        priority: 'MEDIUM',
        status: 'IN_PROGRESS',
      },
    }),
  ]);
  console.log('✓ Created 5 tasks');

  // Create activities
  console.log('\n📝 Creating activities...');
  await Promise.all([
    prisma.activity.create({
      data: {
        organizationId: org.id,
        userId: userId,
        contactId: contacts[0].id,
        accountId: accounts[0].id,
        dealId: deals[0].id,
        type: 'CALL',
        subject: 'Discovery call with Acme Corp',
        description: 'Discussed technical requirements and integration needs. Very positive response.',
        outcome: 'POSITIVE',
        duration: 45,
        occurredAt: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000),
      },
    }),
    prisma.activity.create({
      data: {
        organizationId: org.id,
        userId: userId,
        contactId: contacts[1].id,
        accountId: accounts[1].id,
        dealId: deals[1].id,
        type: 'EMAIL',
        subject: 'Sent proposal to TechStart Inc',
        description: 'Comprehensive proposal with pricing, timeline, and deliverables',
        outcome: 'NEUTRAL',
        occurredAt: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000),
      },
    }),
    prisma.activity.create({
      data: {
        organizationId: org.id,
        userId: userId,
        contactId: contacts[2].id,
        accountId: accounts[2].id,
        dealId: deals[2].id,
        type: 'MEETING',
        subject: 'Product demo for Global Solutions',
        description: 'Demonstrated key features and capabilities. Team was impressed.',
        outcome: 'POSITIVE',
        duration: 60,
        occurredAt: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000),
      },
    }),
    prisma.activity.create({
      data: {
        organizationId: org.id,
        userId: userId,
        contactId: contacts[3].id,
        accountId: accounts[3].id,
        dealId: deals[3].id,
        type: 'CALL',
        subject: 'Initial discovery call',
        description: 'Learned about their current systems and pain points',
        outcome: 'NEUTRAL',
        duration: 30,
        occurredAt: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000),
      },
    }),
    prisma.activity.create({
      data: {
        organizationId: org.id,
        userId: userId,
        contactId: contacts[4].id,
        accountId: accounts[4].id,
        dealId: deals[4].id,
        type: 'MEETING',
        subject: 'Requirements gathering',
        description: 'Met with marketing team to understand automation needs',
        outcome: 'POSITIVE',
        duration: 45,
        occurredAt: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000),
      },
    }),
  ]);
  console.log('✓ Created 5 activities');

  console.log('\n========================================');
  console.log('✨ Demo Data Seeded Successfully!');
  console.log('========================================');
  console.log(`Email:    ${email}`);
  console.log(`Password: ${password}`);
  console.log(`Org:      ${orgName}`);
  console.log('========================================');
  console.log(`📊 Deal Stages: ${stages.length}`);
  console.log(`📈 Lead Sources: ${leadSources.length}`);
  console.log(`🏷️  Tags: ${tags.length}`);
  console.log(`👥 Contacts: ${contacts.length}`);
  console.log(`🏢 Accounts: ${accounts.length}`);
  console.log(`💰 Deals: ${deals.length} (Total Pipeline: $${deals.reduce((sum, d) => sum + Number(d.value), 0).toLocaleString()})`);
  console.log(`✅ Tasks: 5`);
  console.log(`📝 Activities: 5`);
  console.log('========================================\n');
}

main()
  .catch((e) => {
    console.error('❌ Error seeding data:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
