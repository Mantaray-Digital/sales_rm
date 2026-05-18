import { mutation } from "./_generated/server";
import { v } from "convex/values";
import * as bcrypt from "bcryptjs";
import { DEFAULT_ROLES, DEFAULT_DEAL_STAGES, DEFAULT_LEAD_STAGES } from "./lib/permissions";
import type { Id } from "./_generated/dataModel";

const BCRYPT_COST = 12;

/**
 * DEMO ACCOUNT CREDENTIALS
 * ========================
 * Email: demo@salesrm.com
 * Password: Demo123!
 * 
 * Additional team members:
 * - sarah.manager@salesrm.com / Demo123! (Manager)
 * - john.rep@salesrm.com / Demo123! (Sales Rep)
 * - emily.rep@salesrm.com / Demo123! (Sales Rep)
 */

export const seedDemoAccount = mutation({
  args: {},
  handler: async (ctx) => {
    const now = Date.now();
    const password = "Demo123!";
    const passwordHash = bcrypt.hashSync(password, BCRYPT_COST);

    // Check if demo account already exists
    const existingUser = await ctx.db
      .query("users")
      .withIndex("email", (q) => q.eq("email", "demo@salesrm.com"))
      .first();

    if (existingUser) {
      return {
        message: "Demo account already exists",
        credentials: {
          email: "demo@salesrm.com",
          password: "Demo123!",
        },
      };
    }

    // ============================================
    // 1. CREATE ORGANIZATION
    // ============================================
    const organizationId = await ctx.db.insert("organizations", {
      name: "Acme Sales Corp",
      timezone: "America/New_York",
      currency: "USD",
      dateFormat: "MM/DD/YYYY",
      status: "ACTIVE",
      isLocked: false,
      createdAt: now,
      updatedAt: now,
    });

    await ctx.db.insert("subscriptions", {
      organizationId,
      creemCustomerId: "seed_customer_" + organizationId,
      status: "ACTIVE",
      plan: "PRO",
      seatsIncluded: 25,
      seatsUsed: 0,
      isTrialing: false,
      cancelAtPeriodEnd: false,
      createdAt: now,
      updatedAt: now,
    });

    // ============================================
    // 2. CREATE ROLES
    // ============================================
    const roleIds: Record<string, any> = {};

    for (const [key, roleData] of Object.entries(DEFAULT_ROLES)) {
      const roleId = await ctx.db.insert("roles", {
        organizationId,
        name: roleData.name,
        description: roleData.description,
        isDefault: key === "REP",
        createdAt: now,
        updatedAt: now,
      });
      roleIds[key] = roleId;

      for (const perm of roleData.permissions) {
        await ctx.db.insert("rolePermissions", {
          roleId,
          permission: perm.permission,
          scope: perm.scope,
        });
      }
    }

    // ============================================
    // 3. CREATE DEAL STAGES
    // ============================================
    const dealStageIds: Id<"dealStages">[] = [];
    for (const stage of DEFAULT_DEAL_STAGES) {
      const stageId = await ctx.db.insert("dealStages", {
        organizationId,
        name: stage.name,
        probability: stage.probability,
        color: stage.color,
        order: stage.order,
        isDefault: stage.isDefault,
        createdAt: now,
        updatedAt: now,
      });
      dealStageIds.push(stageId);
    }

    // ============================================
    // 4. CREATE LEAD STAGES
    // ============================================
    const leadStageIds: Id<"leadStages">[] = [];
    for (const stage of DEFAULT_LEAD_STAGES) {
      const stageId = await ctx.db.insert("leadStages", {
        organizationId,
        name: stage.name,
        description: stage.description,
        color: stage.color,
        order: stage.order,
        isDefault: stage.isDefault,
        isConvertible: stage.isConvertible,
        createdAt: now,
        updatedAt: now,
      });
      leadStageIds.push(stageId);
    }

    // ============================================
    // 5. CREATE LEAD SOURCES
    // ============================================
    const leadSources = [
      { name: "Website", type: "INBOUND" },
      { name: "Referral", type: "REFERRAL" },
      { name: "LinkedIn", type: "SOCIAL" },
      { name: "Trade Show", type: "EVENT" },
      { name: "Cold Outreach", type: "OUTBOUND" },
    ];
    const leadSourceIds: Id<"leadSources">[] = [];
    for (const source of leadSources) {
      const sourceId = await ctx.db.insert("leadSources", {
        organizationId,
        name: source.name,
        type: source.type,
        createdAt: now,
      });
      leadSourceIds.push(sourceId);
    }

    // ============================================
    // 6. CREATE TAGS
    // ============================================
    const tags = [
      { name: "VIP", color: "#f59e0b" },
      { name: "Enterprise", color: "#8b5cf6" },
      { name: "SMB", color: "#3b82f6" },
      { name: "Hot Lead", color: "#ef4444" },
      { name: "Needs Follow-up", color: "#10b981" },
      { name: "Decision Maker", color: "#ec4899" },
    ];
    const tagIds: Id<"tags">[] = [];
    for (const tag of tags) {
      const tagId = await ctx.db.insert("tags", {
        organizationId,
        name: tag.name,
        color: tag.color,
        createdAt: now,
      });
      tagIds.push(tagId);
    }

    // ============================================
    // 7. CREATE ADMIN USER (demo@salesrm.com)
    // ============================================
    const adminUserId = await ctx.db.insert("users", {
      organizationId,
      email: "demo@salesrm.com",
      passwordHash,
      name: "Alex Demo",
      role: "ADMIN",
      customRoleId: roleIds.ADMIN,
      isOwner: true,
      tokenVersion: 0,
      createdAt: now,
      updatedAt: now,
    });

    // ============================================
    // 8. CREATE TEAM
    // ============================================
    const salesTeamId = await ctx.db.insert("teams", {
      organizationId,
      name: "Sales Team Alpha",
      managerId: adminUserId,
      createdAt: now,
      updatedAt: now,
    });

    // Update admin with team
    await ctx.db.patch(adminUserId, { teamId: salesTeamId });

    // ============================================
    // 9. CREATE TEAM MEMBERS
    // ============================================
    const managerUserId = await ctx.db.insert("users", {
      organizationId,
      teamId: salesTeamId,
      email: "sarah.manager@salesrm.com",
      passwordHash,
      name: "Sarah Johnson",
      role: "MANAGER",
      customRoleId: roleIds.MANAGER,
      isOwner: false,
      tokenVersion: 0,
      createdAt: now,
      updatedAt: now,
    });

    const rep1UserId = await ctx.db.insert("users", {
      organizationId,
      teamId: salesTeamId,
      email: "john.rep@salesrm.com",
      passwordHash,
      name: "John Smith",
      role: "REP",
      customRoleId: roleIds.REP,
      isOwner: false,
      tokenVersion: 0,
      createdAt: now,
      updatedAt: now,
    });

    const rep2UserId = await ctx.db.insert("users", {
      organizationId,
      teamId: salesTeamId,
      email: "emily.rep@salesrm.com",
      passwordHash,
      name: "Emily Davis",
      role: "REP",
      customRoleId: roleIds.REP,
      isOwner: false,
      tokenVersion: 0,
      createdAt: now,
      updatedAt: now,
    });

    const allUserIds = [adminUserId, managerUserId, rep1UserId, rep2UserId];

    // ============================================
    // 10. CREATE ACCOUNTS (Companies)
    // ============================================
    const accountsData = [
      { name: "TechCorp Industries", industry: "Technology", website: "https://techcorp.example.com", employeeCount: 500, annualRevenue: 50000000, healthScore: 85 },
      { name: "Global Finance Ltd", industry: "Financial Services", website: "https://globalfinance.example.com", employeeCount: 2000, annualRevenue: 200000000, healthScore: 92 },
      { name: "HealthFirst Medical", industry: "Healthcare", website: "https://healthfirst.example.com", employeeCount: 350, annualRevenue: 25000000, healthScore: 78 },
      { name: "RetailMax Stores", industry: "Retail", website: "https://retailmax.example.com", employeeCount: 1200, annualRevenue: 80000000, healthScore: 65 },
      { name: "CloudNine Solutions", industry: "Technology", website: "https://cloudnine.example.com", employeeCount: 150, annualRevenue: 15000000, healthScore: 88 },
      { name: "GreenEnergy Corp", industry: "Energy", website: "https://greenenergy.example.com", employeeCount: 800, annualRevenue: 120000000, healthScore: 72 },
      { name: "MediaWave Studios", industry: "Media", website: "https://mediawave.example.com", employeeCount: 200, annualRevenue: 30000000, healthScore: 81 },
      { name: "LogiTrans Shipping", industry: "Logistics", website: "https://logitrans.example.com", employeeCount: 3000, annualRevenue: 500000000, healthScore: 55 },
    ];

    const accountIds: Id<"accounts">[] = [];
    for (let i = 0; i < accountsData.length; i++) {
      const acc = accountsData[i];
      const ownerId = allUserIds[i % allUserIds.length];
      const accountId = await ctx.db.insert("accounts", {
        organizationId,
        ownerId,
        name: acc.name,
        industry: acc.industry,
        website: acc.website,
        employeeCount: acc.employeeCount,
        annualRevenue: acc.annualRevenue,
        healthScore: acc.healthScore,
        healthScoreUpdatedAt: now,
        addressCity: ["New York", "San Francisco", "Chicago", "Boston", "Austin", "Seattle", "Denver", "Miami"][i],
        addressState: ["NY", "CA", "IL", "MA", "TX", "WA", "CO", "FL"][i],
        addressCountry: "USA",
        createdAt: now,
        updatedAt: now,
        createdBy: ownerId,
        updatedBy: ownerId,
      });
      accountIds.push(accountId);

      // Add tags to accounts
      if (acc.annualRevenue > 100000000) {
        await ctx.db.insert("accountTags", { accountId, tagId: tagIds[1] }); // Enterprise
      } else {
        await ctx.db.insert("accountTags", { accountId, tagId: tagIds[2] }); // SMB
      }
      if (acc.healthScore >= 85) {
        await ctx.db.insert("accountTags", { accountId, tagId: tagIds[0] }); // VIP
      }
    }

    // ============================================
    // 11. CREATE CONTACTS
    // ============================================
    const contactsData = [
      { name: "Michael Chen", email: "mchen@techcorp.example.com", title: "VP of Engineering", phone: "+1-555-0101", status: "CLIENT" as const, accountIdx: 0 },
      { name: "Lisa Wang", email: "lwang@techcorp.example.com", title: "CTO", phone: "+1-555-0102", status: "CLIENT" as const, accountIdx: 0 },
      { name: "Robert Miller", email: "rmiller@globalfinance.example.com", title: "CFO", phone: "+1-555-0103", status: "CLIENT" as const, accountIdx: 1 },
      { name: "Jennifer Adams", email: "jadams@globalfinance.example.com", title: "Director of Operations", phone: "+1-555-0104", status: "PROSPECT" as const, accountIdx: 1 },
      { name: "David Kim", email: "dkim@healthfirst.example.com", title: "CEO", phone: "+1-555-0105", status: "CLIENT" as const, accountIdx: 2 },
      { name: "Sarah Thompson", email: "sthompson@retailmax.example.com", title: "Head of Procurement", phone: "+1-555-0106", status: "PROSPECT" as const, accountIdx: 3 },
      { name: "James Wilson", email: "jwilson@cloudnine.example.com", title: "Founder", phone: "+1-555-0107", status: "CLIENT" as const, accountIdx: 4 },
      { name: "Amanda Brown", email: "abrown@cloudnine.example.com", title: "VP Sales", phone: "+1-555-0108", status: "LEAD" as const, accountIdx: 4 },
      { name: "Chris Taylor", email: "ctaylor@greenenergy.example.com", title: "COO", phone: "+1-555-0109", status: "PROSPECT" as const, accountIdx: 5 },
      { name: "Michelle Garcia", email: "mgarcia@mediawave.example.com", title: "Creative Director", phone: "+1-555-0110", status: "CLIENT" as const, accountIdx: 6 },
      { name: "Kevin Lee", email: "klee@logitrans.example.com", title: "VP Logistics", phone: "+1-555-0111", status: "LEAD" as const, accountIdx: 7 },
      { name: "Rachel Martinez", email: "rmartinez@logitrans.example.com", title: "Supply Chain Manager", phone: "+1-555-0112", status: "INACTIVE" as const, accountIdx: 7 },
    ];

    const contactIds: Id<"contacts">[] = [];
    for (let i = 0; i < contactsData.length; i++) {
      const c = contactsData[i];
      const ownerId = allUserIds[i % allUserIds.length];
      const contactId = await ctx.db.insert("contacts", {
        organizationId,
        accountId: accountIds[c.accountIdx],
        ownerId,
        name: c.name,
        email: c.email,
        title: c.title,
        phone: c.phone,
        status: c.status,
        isPrimary: i % 2 === 0,
        leadSourceId: leadSourceIds[i % leadSourceIds.length],
        createdAt: now - (i * 86400000), // Stagger creation dates
        updatedAt: now,
        createdBy: ownerId,
        updatedBy: ownerId,
      });
      contactIds.push(contactId);

      // Add tags to contacts
      if (c.title.includes("CEO") || c.title.includes("CTO") || c.title.includes("CFO")) {
        await ctx.db.insert("contactTags", { contactId, tagId: tagIds[5] }); // Decision Maker
      }
      if (c.status === "LEAD") {
        await ctx.db.insert("contactTags", { contactId, tagId: tagIds[3] }); // Hot Lead
      }
    }

    // ============================================
    // 12. CREATE LEADS
    // ============================================
    const leadsData = [
      { firstName: "Tom", lastName: "Anderson", email: "tanderson@startup.io", company: "StartupIO", jobTitle: "Founder", score: 85, stageIdx: 0, temperature: "HOT" as const, priority: "HIGH" as const },
      { firstName: "Nina", lastName: "Patel", email: "npatel@innovate.co", company: "Innovate Co", jobTitle: "Head of Growth", score: 72, stageIdx: 1, temperature: "WARM" as const, priority: "MEDIUM" as const },
      { firstName: "Mark", lastName: "Stevens", email: "mstevens@enterprise.com", company: "Enterprise Inc", jobTitle: "IT Director", score: 90, stageIdx: 2, temperature: "HOT" as const, priority: "HIGH" as const },
      { firstName: "Jessica", lastName: "Wong", email: "jwong@scaleup.io", company: "ScaleUp", jobTitle: "CEO", score: 65, stageIdx: 0, temperature: "WARM" as const, priority: "MEDIUM" as const },
      { firstName: "Brian", lastName: "O'Connor", email: "boconnor@fasttrack.com", company: "FastTrack Ltd", jobTitle: "VP Operations", score: 45, stageIdx: 1, temperature: "COLD" as const, priority: "LOW" as const },
      { firstName: "Laura", lastName: "Chen", email: "lchen@digital.io", company: "Digital Agency", jobTitle: "Marketing Director", score: 78, stageIdx: 2, temperature: "HOT" as const, priority: "HIGH" as const },
      { firstName: "Daniel", lastName: "Murphy", email: "dmurphy@solutions.co", company: "Solutions Corp", jobTitle: "CTO", score: 55, stageIdx: 0, temperature: "COLD" as const, priority: "LOW" as const },
      { firstName: "Sophia", lastName: "Rodriguez", email: "srodriguez@growth.io", company: "Growth Partners", jobTitle: "Partner", score: 88, stageIdx: 2, temperature: "HOT" as const, priority: "HIGH" as const },
    ];

    const leadIds: Id<"leads">[] = [];
    for (let i = 0; i < leadsData.length; i++) {
      const l = leadsData[i];
      const ownerId = allUserIds[i % allUserIds.length];
      const stageIdx = l.stageIdx;
      const leadId = await ctx.db.insert("leads", {
        organizationId,
        stageId: leadStageIds[stageIdx],
        ownerId,
        leadSourceId: leadSourceIds[i % leadSourceIds.length],
        firstName: l.firstName,
        lastName: l.lastName,
        email: l.email,
        company: l.company,
        jobTitle: l.jobTitle,
        score: l.score,
        status: "ACTIVE" as const,
        temperature: l.temperature,
        priority: l.priority,
        utmSource: ["google", "linkedin", "direct", "referral"][i % 4],
        utmMedium: ["cpc", "organic", "social", "email"][i % 4],
        createdAt: now - (i * 43200000), // Stagger creation
        updatedAt: now,
      });
      leadIds.push(leadId);

      // Add tags
      if (l.temperature === "HOT") {
        await ctx.db.insert("leadTags", { leadId, tagId: tagIds[3] }); // Hot Lead
      }
      if (l.score >= 80) {
        await ctx.db.insert("leadTags", { leadId, tagId: tagIds[4] }); // Needs Follow-up
      }
    }

    // ============================================
    // 13. CREATE DEALS
    // ============================================
    const dealsData = [
      { name: "TechCorp Enterprise License", value: 150000, status: "OPEN" as const, stageIdx: 3, contactIdx: 0, accountIdx: 0, temperature: "HOT" as const, priority: "HIGH" as const, daysOffset: -30 },
      { name: "Global Finance Implementation", value: 500000, status: "OPEN" as const, stageIdx: 2, contactIdx: 2, accountIdx: 1, temperature: "WARM" as const, priority: "HIGH" as const, daysOffset: -20 },
      { name: "HealthFirst Annual Contract", value: 75000, status: "WON" as const, stageIdx: 4, contactIdx: 4, accountIdx: 2, temperature: "HOT" as const, priority: "MEDIUM" as const, daysOffset: -60 },
      { name: "RetailMax Pilot Program", value: 25000, status: "OPEN" as const, stageIdx: 1, contactIdx: 5, accountIdx: 3, temperature: "COLD" as const, priority: "LOW" as const, daysOffset: -10 },
      { name: "CloudNine Expansion", value: 200000, status: "OPEN" as const, stageIdx: 3, contactIdx: 6, accountIdx: 4, temperature: "HOT" as const, priority: "HIGH" as const, daysOffset: -15 },
      { name: "GreenEnergy Consulting", value: 80000, status: "LOST" as const, stageIdx: 4, contactIdx: 8, accountIdx: 5, temperature: "COLD" as const, priority: "MEDIUM" as const, daysOffset: -45 },
      { name: "MediaWave Production Suite", value: 45000, status: "WON" as const, stageIdx: 4, contactIdx: 9, accountIdx: 6, temperature: "HOT" as const, priority: "MEDIUM" as const, daysOffset: -90 },
      { name: "LogiTrans Fleet Management", value: 350000, status: "OPEN" as const, stageIdx: 2, contactIdx: 10, accountIdx: 7, temperature: "WARM" as const, priority: "HIGH" as const, daysOffset: -5 },
      { name: "TechCorp Support Renewal", value: 30000, status: "OPEN" as const, stageIdx: 4, contactIdx: 1, accountIdx: 0, temperature: "WARM" as const, priority: "MEDIUM" as const, daysOffset: -7 },
      { name: "Enterprise Training Package", value: 15000, status: "OPEN" as const, stageIdx: 0, contactIdx: 3, accountIdx: 1, temperature: "COLD" as const, priority: "LOW" as const, daysOffset: -2 },
    ];

    const dealIds: Id<"deals">[] = [];
    for (let i = 0; i < dealsData.length; i++) {
      const d = dealsData[i];
      const ownerId = allUserIds[i % allUserIds.length];
      const stage = DEFAULT_DEAL_STAGES[d.stageIdx];
      const createdAt = now + (d.daysOffset * 86400000);
      
      const dealId = await ctx.db.insert("deals", {
        organizationId,
        contactId: contactIds[d.contactIdx],
        accountId: accountIds[d.accountIdx],
        ownerId,
        stageId: dealStageIds[d.stageIdx],
        leadSourceId: leadSourceIds[i % leadSourceIds.length],
        name: d.name,
        value: d.value,
        currency: "USD",
        probability: stage.probability,
        weightedValue: d.value * (stage.probability / 100),
        expectedCloseDate: now + ((30 - d.daysOffset) * 86400000),
        actualCloseDate: d.status !== "OPEN" ? now + (d.daysOffset * 86400000) : undefined,
        closedAt: d.status !== "OPEN" ? now + (d.daysOffset * 86400000) : undefined,
        status: d.status,
        temperature: d.temperature,
        priority: d.priority,
        position: i,
        lastActivityAt: now,
        createdAt,
        updatedAt: now,
        createdBy: ownerId,
        updatedBy: ownerId,
      });
      dealIds.push(dealId);

      // Add tags
      if (d.value >= 200000) {
        await ctx.db.insert("dealTags", { dealId, tagId: tagIds[1] }); // Enterprise
      }
      if (d.temperature === "HOT") {
        await ctx.db.insert("dealTags", { dealId, tagId: tagIds[3] }); // Hot Lead
      }
    }

    // ============================================
    // 14. CREATE ACTIVITIES
    // ============================================
    const activitiesData = [
      { type: "CALL" as const, subject: "Discovery call with Michael Chen", contactIdx: 0, dealIdx: 0, outcome: "POSITIVE" as const, duration: 30, daysOffset: -5 },
      { type: "EMAIL" as const, subject: "Sent proposal to TechCorp", contactIdx: 0, dealIdx: 0, outcome: "NEUTRAL" as const, daysOffset: -4 },
      { type: "MEETING" as const, subject: "Product demo for Global Finance", contactIdx: 2, dealIdx: 1, outcome: "POSITIVE" as const, duration: 60, daysOffset: -3 },
      { type: "NOTE" as const, subject: "Competitor analysis notes", contactIdx: 2, dealIdx: 1, daysOffset: -2 },
      { type: "CALL" as const, subject: "Follow-up with HealthFirst CEO", contactIdx: 4, dealIdx: 2, outcome: "POSITIVE" as const, duration: 15, daysOffset: -30 },
      { type: "EMAIL" as const, subject: "Contract signed - HealthFirst", contactIdx: 4, dealIdx: 2, outcome: "POSITIVE" as const, daysOffset: -28 },
      { type: "MEETING" as const, subject: "Kickoff meeting - MediaWave", contactIdx: 9, dealIdx: 6, outcome: "POSITIVE" as const, duration: 45, daysOffset: -85 },
      { type: "CALL" as const, subject: "Negotiation call - CloudNine", contactIdx: 6, dealIdx: 4, outcome: "NEUTRAL" as const, duration: 25, daysOffset: -1 },
      { type: "EMAIL" as const, subject: "Pricing discussion - LogiTrans", contactIdx: 10, dealIdx: 7, outcome: "NEUTRAL" as const, daysOffset: -1 },
      { type: "NOTE" as const, subject: "Budget concerns noted for RetailMax", contactIdx: 5, dealIdx: 3, daysOffset: 0 },
      { type: "CALL" as const, subject: "Initial outreach - New lead Tom", leadIdx: 0, outcome: "POSITIVE" as const, duration: 10, daysOffset: 0 },
      { type: "EMAIL" as const, subject: "Sent intro materials to Nina", leadIdx: 1, outcome: "NEUTRAL" as const, daysOffset: -1 },
      { type: "MEETING" as const, subject: "Qualification call with Mark Stevens", leadIdx: 2, outcome: "POSITIVE" as const, duration: 30, daysOffset: -2 },
    ];

    for (let i = 0; i < activitiesData.length; i++) {
      const a = activitiesData[i];
      const userId = allUserIds[i % allUserIds.length];
      const occurredAt = now + (a.daysOffset * 86400000);

      await ctx.db.insert("activities", {
        organizationId,
        userId,
        type: a.type,
        contactId: a.contactIdx !== undefined ? contactIds[a.contactIdx] : undefined,
        dealId: a.dealIdx !== undefined ? dealIds[a.dealIdx] : undefined,
        leadId: (a as any).leadIdx !== undefined ? leadIds[(a as any).leadIdx] : undefined,
        subject: a.subject,
        description: `Activity logged for ${a.subject}`,
        outcome: a.outcome,
        duration: a.duration,
        occurredAt,
        createdAt: occurredAt,
        updatedAt: now,
      });
    }

    // ============================================
    // 15. CREATE TASKS
    // ============================================
    const tasksData = [
      { title: "Follow up on TechCorp proposal", priority: "HIGH" as const, status: "TODO" as const, contactIdx: 0, dealIdx: 0, daysOffset: 2 },
      { title: "Schedule demo for Global Finance team", priority: "HIGH" as const, status: "IN_PROGRESS" as const, contactIdx: 2, dealIdx: 1, daysOffset: 1 },
      { title: "Send contract to CloudNine", priority: "MEDIUM" as const, status: "TODO" as const, contactIdx: 6, dealIdx: 4, daysOffset: 3 },
      { title: "Prepare pricing options for LogiTrans", priority: "HIGH" as const, status: "TODO" as const, contactIdx: 10, dealIdx: 7, daysOffset: 5 },
      { title: "Call RetailMax to address concerns", priority: "LOW" as const, status: "TODO" as const, contactIdx: 5, dealIdx: 3, daysOffset: 7 },
      { title: "Send case studies to new lead Tom", priority: "HIGH" as const, status: "COMPLETED" as const, leadIdx: 0, daysOffset: -1 },
      { title: "Qualify lead - Mark Stevens", priority: "HIGH" as const, status: "COMPLETED" as const, leadIdx: 2, daysOffset: -2 },
      { title: "Set up intro call with Jessica Wong", priority: "MEDIUM" as const, status: "TODO" as const, leadIdx: 3, daysOffset: 4 },
      { title: "Review quarterly targets", priority: "MEDIUM" as const, status: "TODO" as const, daysOffset: 10 },
      { title: "Update CRM data for all accounts", priority: "LOW" as const, status: "TODO" as const, daysOffset: 14 },
    ];

    for (let i = 0; i < tasksData.length; i++) {
      const t = tasksData[i];
      const assigneeId = allUserIds[i % allUserIds.length];
      const createdById = adminUserId;
      const dueDate = now + (t.daysOffset * 86400000);

      await ctx.db.insert("tasks", {
        organizationId,
        assigneeId,
        createdById,
        contactId: t.contactIdx !== undefined ? contactIds[t.contactIdx] : undefined,
        dealId: t.dealIdx !== undefined ? dealIds[t.dealIdx] : undefined,
        leadId: (t as any).leadIdx !== undefined ? leadIds[(t as any).leadIdx] : undefined,
        title: t.title,
        description: `Task: ${t.title}`,
        dueDate,
        priority: t.priority,
        status: t.status,
        completedAt: t.status === "COMPLETED" ? now : undefined,
        reminderSent: false,
        escalationLevel: 0,
        createdAt: now - 86400000,
        updatedAt: now,
      });
    }

    // ============================================
    // 16. CREATE NOTIFICATIONS
    // ============================================
    const notificationsData = [
      { userId: adminUserId, type: "DEAL_WON" as const, title: "Deal Won!", message: "HealthFirst Annual Contract worth $75,000 has been closed won." },
      { userId: adminUserId, type: "TASK_DUE_SOON" as const, title: "Task Due Soon", message: "Follow up on TechCorp proposal is due in 2 days." },
      { userId: managerUserId, type: "DEAL_AT_RISK" as const, title: "Deal at Risk", message: "RetailMax Pilot Program has been inactive for 10 days." },
      { userId: rep1UserId, type: "TASK_ASSIGNED" as const, title: "New Task Assigned", message: "You have been assigned: Schedule demo for Global Finance team." },
      { userId: rep2UserId, type: "TEAM_ACTIVITY" as const, title: "Team Update", message: "Sarah Johnson closed a deal worth $75,000." },
    ];

    for (const n of notificationsData) {
      await ctx.db.insert("notifications", {
        userId: n.userId,
        type: n.type,
        title: n.title,
        message: n.message,
        isRead: false,
        createdAt: now - Math.floor(Math.random() * 86400000),
      });
    }

    // ============================================
    // 17. CREATE DEAL REASONS
    // ============================================
    const dealReasons = [
      { name: "Price competitive", type: "WON" as const, category: "Pricing" },
      { name: "Best features", type: "WON" as const, category: "Product" },
      { name: "Great support", type: "WON" as const, category: "Service" },
      { name: "Budget constraints", type: "LOST" as const, category: "Pricing" },
      { name: "Chose competitor", type: "LOST" as const, category: "Competition" },
      { name: "Project cancelled", type: "LOST" as const, category: "Timing" },
      { name: "No decision made", type: "LOST" as const, category: "Timing" },
    ];

    for (const reason of dealReasons) {
      await ctx.db.insert("dealReasons", {
        organizationId,
        name: reason.name,
        type: reason.type,
        category: reason.category,
        createdAt: now,
      });
    }

    return {
      success: true,
      message: "Demo account created successfully!",
      credentials: {
        admin: { email: "demo@salesrm.com", password: "Demo123!", name: "Alex Demo", role: "Admin" },
        manager: { email: "sarah.manager@salesrm.com", password: "Demo123!", name: "Sarah Johnson", role: "Manager" },
        rep1: { email: "john.rep@salesrm.com", password: "Demo123!", name: "John Smith", role: "Sales Rep" },
        rep2: { email: "emily.rep@salesrm.com", password: "Demo123!", name: "Emily Davis", role: "Sales Rep" },
      },
      summary: {
        organization: "Acme Sales Corp",
        accounts: accountsData.length,
        contacts: contactsData.length,
        leads: leadsData.length,
        deals: dealsData.length,
        activities: activitiesData.length,
        tasks: tasksData.length,
        teamMembers: 4,
      },
    };
  },
});

export const migrateLeadStatus = mutation({
  args: {},
  handler: async (ctx) => {
    const leads = await ctx.db.query("leads").collect();
    
    let updated = 0;
    for (const lead of leads) {
      const oldStatus = lead.status as string;
      let newStatus: "ACTIVE" | "CONVERTED" | "LOST" = "ACTIVE";
      
      if (oldStatus === "CONVERTED") {
        newStatus = "CONVERTED";
      } else if (oldStatus === "LOST") {
        newStatus = "LOST";
      } else {
        newStatus = "ACTIVE";
      }
      
      if (oldStatus !== newStatus) {
        await ctx.db.patch(lead._id, { status: newStatus });
        updated++;
      }
    }
    
    return { message: `Migrated ${updated} leads to new status values`, total: leads.length };
  },
});
