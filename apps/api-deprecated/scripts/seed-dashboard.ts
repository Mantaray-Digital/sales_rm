import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  // Use the test user we created
  const orgId = '8a0655e4-5719-450b-9c0c-65f5ed7dec39';
  const userId = 'fe903bd3-c9f0-4e72-931c-9f5f445b614f';

  console.log('Creating lead sources...');
  await prisma.leadSource.deleteMany({ where: { organizationId: orgId } });
  const leadSources = await Promise.all([
    prisma.leadSource.create({
      data: {
        organizationId: orgId,
        name: 'Website',
        type: 'website',
      },
    }),
    prisma.leadSource.create({
      data: {
        organizationId: orgId,
        name: 'Referral',
        type: 'referral',
      },
    }),
    prisma.leadSource.create({
      data: {
        organizationId: orgId,
        name: 'LinkedIn',
        type: 'cold_outreach',
      },
    }),
    prisma.leadSource.create({
      data: {
        organizationId: orgId,
        name: 'Cold Call',
        type: 'cold_outreach',
      },
    }),
    prisma.leadSource.create({
      data: {
        organizationId: orgId,
        name: 'Trade Show',
        type: 'trade_show',
      },
    }),
    prisma.leadSource.create({
      data: {
        organizationId: orgId,
        name: 'Google Ads',
        type: 'other',
      },
    }),
  ]);

  console.log('Creating tags...');
  await prisma.tag.deleteMany({ where: { organizationId: orgId } });
  const tagsData = await Promise.all([
    prisma.tag.create({
      data: {
        organizationId: orgId,
        name: 'VIP',
        color: '#ef4444',
      },
    }),
    prisma.tag.create({
      data: {
        organizationId: orgId,
        name: 'Enterprise',
        color: '#8b5cf6',
      },
    }),
    prisma.tag.create({
      data: {
        organizationId: orgId,
        name: 'Startup',
        color: '#10b981',
      },
    }),
    prisma.tag.create({
      data: {
        organizationId: orgId,
        name: 'High Priority',
        color: '#f59e0b',
      },
    }),
    prisma.tag.create({
      data: {
        organizationId: orgId,
        name: 'Follow Up',
        color: '#3b82f6',
      },
    }),
    prisma.tag.create({
      data: {
        organizationId: orgId,
        name: 'Decision Maker',
        color: '#ec4899',
      },
    }),
  ]);

  console.log('Creating deal stages...');
  const stages = await Promise.all([
    prisma.dealStage.create({
      data: {
        organizationId: orgId,
        name: 'Prospect',
        probability: 10,
        order: 1,
        color: '#ef4444',
      },
    }),
    prisma.dealStage.create({
      data: {
        organizationId: orgId,
        name: 'Qualified',
        probability: 25,
        order: 2,
        color: '#f59e0b',
      },
    }),
    prisma.dealStage.create({
      data: {
        organizationId: orgId,
        name: 'Proposal',
        probability: 50,
        order: 3,
        color: '#3b82f6',
      },
    }),
    prisma.dealStage.create({
      data: {
        organizationId: orgId,
        name: 'Negotiation',
        probability: 75,
        order: 4,
        color: '#10b981',
      },
    }),
  ]);

  console.log('Creating contacts...');
  const contacts = await Promise.all([
    prisma.contact.create({
      data: {
        organizationId: orgId,
        ownerId: userId,
        name: 'Sarah Chen',
        email: 'sarah@acmecorp.com',
        status: 'CLIENT',
        createdBy: userId,
        updatedBy: userId,
      },
    }),
    prisma.contact.create({
      data: {
        organizationId: orgId,
        ownerId: userId,
        name: 'James Wilson',
        email: 'james@techstart.com',
        status: 'PROSPECT',
        createdBy: userId,
        updatedBy: userId,
      },
    }),
    prisma.contact.create({
      data: {
        organizationId: orgId,
        ownerId: userId,
        name: 'Maria Rodriguez',
        email: 'maria@globalsolutions.com',
        status: 'PROSPECT',
        createdBy: userId,
        updatedBy: userId,
      },
    }),
  ]);

  console.log('Creating accounts...');
  const accounts = await Promise.all([
    prisma.account.create({
      data: {
        organizationId: orgId,
        ownerId: userId,
        name: 'Acme Corp',
        createdBy: userId,
        updatedBy: userId,
      },
    }),
    prisma.account.create({
      data: {
        organizationId: orgId,
        ownerId: userId,
        name: 'TechStart Inc',
        createdBy: userId,
        updatedBy: userId,
      },
    }),
    prisma.account.create({
      data: {
        organizationId: orgId,
        ownerId: userId,
        name: 'Global Solutions Ltd',
        createdBy: userId,
        updatedBy: userId,
      },
    }),
  ]);

  console.log('Creating deals...');
  const deals = await Promise.all([
    prisma.deal.create({
      data: {
        organizationId: orgId,
        ownerId: userId,
        contactId: contacts[0].id,
        accountId: accounts[0].id,
        stageId: stages[3].id, // Negotiation
        name: 'Enterprise Software Platform',
        value: 45000,
        probability: 75,
        weightedValue: 33750,
        expectedCloseDate: new Date('2024-02-28'),
        status: 'OPEN',
        temperature: 'HOT',
        priority: 'HIGH',
        createdBy: userId,
        updatedBy: userId,
        lastActivityAt: new Date('2024-01-15'),
      },
    }),
    prisma.deal.create({
      data: {
        organizationId: orgId,
        ownerId: userId,
        contactId: contacts[1].id,
        accountId: accounts[1].id,
        stageId: stages[2].id, // Proposal
        name: 'SaaS Annual Subscription',
        value: 28000,
        probability: 50,
        weightedValue: 14000,
        expectedCloseDate: new Date('2024-03-15'),
        status: 'OPEN',
        temperature: 'WARM',
        priority: 'MEDIUM',
        createdBy: userId,
        updatedBy: userId,
        lastActivityAt: new Date('2024-01-14'),
      },
    }),
    prisma.deal.create({
      data: {
        organizationId: orgId,
        ownerId: userId,
        contactId: contacts[2].id,
        accountId: accounts[2].id,
        stageId: stages[1].id, // Qualified
        name: 'Digital Transformation Project',
        value: 62000,
        probability: 25,
        weightedValue: 15500,
        expectedCloseDate: new Date('2024-04-30'),
        status: 'OPEN',
        temperature: 'WARM',
        priority: 'HIGH',
        createdBy: userId,
        updatedBy: userId,
        lastActivityAt: new Date('2024-01-10'),
      },
    }),
  ]);

  console.log('Creating tasks...');
  await Promise.all([
    prisma.task.create({
      data: {
        organizationId: orgId,
        assigneeId: userId,
        createdById: userId,
        dealId: deals[0].id,
        title: 'Follow up with Acme Corp on contract terms',
        description: 'Discuss final pricing and payment schedule',
        dueDate: new Date('2024-01-17'),
        priority: 'HIGH',
        status: 'TODO',
      },
    }),
    prisma.task.create({
      data: {
        organizationId: orgId,
        assigneeId: userId,
        createdById: userId,
        dealId: deals[1].id,
        title: 'Send proposal to TechStart Inc',
        description: 'Include implementation timeline',
        dueDate: new Date('2024-01-17'),
        priority: 'HIGH',
        status: 'TODO',
      },
    }),
    prisma.task.create({
      data: {
        organizationId: orgId,
        assigneeId: userId,
        createdById: userId,
        dealId: deals[2].id,
        title: 'Schedule demo with Global Solutions',
        description: 'Product walkthrough',
        dueDate: new Date('2024-01-10'),
        priority: 'MEDIUM',
        status: 'TODO',
      },
    }),
  ]);

  console.log('Creating activities...');
  await Promise.all([
    prisma.activity.create({
      data: {
        organizationId: orgId,
        userId: userId,
        contactId: contacts[0].id,
        accountId: accounts[0].id,
        dealId: deals[0].id,
        type: 'CALL',
        subject: 'Discovery call with Acme Corp',
        description: 'Discussed technical requirements and integration needs',
        outcome: 'POSITIVE',
        duration: 45,
        occurredAt: new Date('2024-01-16T14:30:00Z'),
      },
    }),
    prisma.activity.create({
      data: {
        organizationId: orgId,
        userId: userId,
        contactId: contacts[1].id,
        accountId: accounts[1].id,
        dealId: deals[1].id,
        type: 'EMAIL',
        subject: 'Sent proposal to TechStart Inc',
        description: 'Comprehensive proposal with pricing and timeline',
        outcome: 'NEUTRAL',
        occurredAt: new Date('2024-01-15T10:15:00Z'),
      },
    }),
    prisma.activity.create({
      data: {
        organizationId: orgId,
        userId: userId,
        contactId: contacts[2].id,
        accountId: accounts[2].id,
        dealId: deals[2].id,
        type: 'MEETING',
        subject: 'Product demo for Global Solutions',
        description: 'Demonstrated key features',
        outcome: 'POSITIVE',
        duration: 60,
        occurredAt: new Date('2024-01-14T15:00:00Z'),
      },
    }),
  ]);

  console.log('✅ Sample data created successfully!');
  console.log(`- ${leadSources.length} lead sources`);
  console.log(`- ${tagsData.length} tags`);
  console.log(`- ${stages.length} deal stages`);
  console.log(`- ${contacts.length} contacts`);
  console.log(`- ${accounts.length} accounts`);
  console.log(`- ${deals.length} deals`);
  console.log('- 3 tasks');
  console.log('- 3 activities');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
