#!/usr/bin/env node
/**
 * End-to-end smoke test against local Convex + Next.js servers.
 * Exercises auth, dashboard, contacts, accounts, deals, leads, tasks, activities,
 * teams, roles, organizations, billing, and notifications.
 *
 * Run with the dev servers up:
 *   npm run dev:backend   (separate terminal)
 *   npm run dev:frontend  (separate terminal)
 *   node scripts/e2e-smoke.mjs
 */

const CONVEX_URL = process.env.NEXT_PUBLIC_CONVEX_URL || "http://127.0.0.1:3210";
const NEXT_URL = process.env.NEXT_URL || "http://127.0.0.1:3000";

const results = [];
let pass = 0;
let fail = 0;

function record(name, ok, detail = "") {
  results.push({ name, ok, detail });
  if (ok) {
    pass++;
    console.log(`PASS  ${name}`);
  } else {
    fail++;
    console.log(`FAIL  ${name}  ${detail}`);
  }
}

async function convexQuery(path, args = {}, token = null) {
  const res = await fetch(`${CONVEX_URL}/api/query`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: JSON.stringify({ path, args, format: "json" }),
  });
  const json = await res.json();
  if (json.status === "error")
    throw new Error(`${path}: ${json.errorMessage || JSON.stringify(json)}`);
  return json.value;
}

async function convexMutation(path, args = {}, token = null) {
  const res = await fetch(`${CONVEX_URL}/api/mutation`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: JSON.stringify({ path, args, format: "json" }),
  });
  const json = await res.json();
  if (json.status === "error")
    throw new Error(`${path}: ${json.errorMessage || JSON.stringify(json)}`);
  return json.value;
}

async function convexAction(path, args = {}, token = null) {
  const res = await fetch(`${CONVEX_URL}/api/action`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: JSON.stringify({ path, args, format: "json" }),
  });
  const json = await res.json();
  if (json.status === "error")
    throw new Error(`${path}: ${json.errorMessage || JSON.stringify(json)}`);
  return json.value;
}

async function signUp({ email, password, name, organizationName }) {
  return convexAction("auth:signIn", {
    provider: "password",
    params: { email, password, name, organizationName, flow: "signUp" },
  });
}

async function signIn({ email, password }) {
  return convexAction("auth:signIn", {
    provider: "password",
    params: { email, password, flow: "signIn" },
  });
}

async function checkPage(path, expectStatus = 200, expectRedirectTo = null) {
  const res = await fetch(`${NEXT_URL}${path}`, { redirect: "manual" });
  if (expectRedirectTo) {
    if (res.status >= 300 && res.status < 400) {
      const loc = res.headers.get("location") || "";
      if (loc.includes(expectRedirectTo)) return true;
      throw new Error(`${path}: redirect to ${loc}, expected ${expectRedirectTo}`);
    }
    throw new Error(`${path}: status ${res.status}, expected redirect to ${expectRedirectTo}`);
  }
  if (res.status !== expectStatus)
    throw new Error(`${path}: status ${res.status}, expected ${expectStatus}`);
  return true;
}

function unwrap(result) {
  if (Array.isArray(result)) return result;
  if (Array.isArray(result?.data)) return result.data;
  return [];
}

async function main() {
  const ts = Date.now();
  const user = {
    email: `e2e-${ts}@e2etest.com`,
    password: "TestPass123!",
    name: "E2E User",
    organizationName: "E2E Test Org",
  };

  let token = null;

  // 1. PUBLIC PAGES
  try {
    await checkPage("/", 200);
    record("public: home page renders", true);
  } catch (e) {
    record("public: home page renders", false, e.message);
  }

  try {
    await checkPage("/signin", 200);
    record("public: signin page renders", true);
  } catch (e) {
    record("public: signin page renders", false, e.message);
  }

  try {
    await checkPage("/signup", 200);
    record("public: signup page renders", true);
  } catch (e) {
    record("public: signup page renders", false, e.message);
  }

  try {
    await checkPage("/forgot-password", 200);
    record("public: forgot-password page renders", true);
  } catch (e) {
    record("public: forgot-password page renders", false, e.message);
  }

  // 2. AUTH GUARDS — middleware should redirect to /signin
  try {
    const res = await fetch(`${NEXT_URL}/dashboard`, { redirect: "manual" });
    if (
      res.status >= 300 &&
      res.status < 400 &&
      (res.headers.get("location") || "").includes("signin")
    ) {
      record("auth-guard: /dashboard redirects unauthenticated user to /signin", true);
    } else {
      throw new Error(`status ${res.status}, location ${res.headers.get("location")}`);
    }
  } catch (e) {
    record("auth-guard: /dashboard redirects unauthenticated user to /signin", false, e.message);
  }

  // 3. SIGNUP
  try {
    const result = await signUp(user);
    if (result?.tokens?.token) {
      token = result.tokens.token;
      record("auth: signup creates user + org and returns token", true);
    } else throw new Error("no token returned");
  } catch (e) {
    record("auth: signup creates user + org and returns token", false, e.message);
    return;
  }

  // 4. SIGNIN
  try {
    const result = await signIn({ email: user.email, password: user.password });
    if (result?.tokens?.token) {
      token = result.tokens.token;
      record("auth: signin returns token", true);
    } else throw new Error("no token returned");
  } catch (e) {
    record("auth: signin returns token", false, e.message);
  }

  // 5. SIGNIN with wrong password
  try {
    await signIn({ email: user.email, password: "wrong-password" });
    record("auth: signin with wrong password rejects", false, "no error thrown");
  } catch (e) {
    record("auth: signin with wrong password rejects", true);
  }

  // 6. DUPLICATE SIGNUP
  try {
    await signUp(user);
    record("auth: duplicate signup is rejected", false, "no error thrown");
  } catch (e) {
    if (/EMAIL_TAKEN|already exists/i.test(e.message))
      record("auth: duplicate signup is rejected", true);
    else record("auth: duplicate signup is rejected", false, e.message);
  }

  // 7. ME QUERY — verifies user has organization, role, isOwner
  let me = null;
  try {
    me = await convexQuery("auth/queries:me", {}, token);
    if (me && me.email === user.email && me.isOwner && me.organization) {
      record(
        `auth: me query returns user + org (hasCompletedOnboarding=${me.hasCompletedOnboarding}, subscription=${!!me.subscription})`,
        true,
      );
    } else throw new Error(`unexpected: ${JSON.stringify(me)}`);
  } catch (e) {
    record("auth: me query returns user with org/role", false, e.message);
  }

  // 8. NO SUBSCRIPTION SHOULD BLOCK ENTITY CREATION
  // Test that contacts.create blocks without subscription
  try {
    await convexMutation(
      "contacts/mutations:create",
      {
        name: "Should Fail",
        email: "blocked@example.com",
      },
      token,
    );
    record("billing: contacts.create blocked without subscription", false, "create succeeded");
  } catch (e) {
    if (/No subscription found/i.test(e.message))
      record(
        "billing: contacts.create blocked without subscription (expected onboarding-first flow)",
        true,
      );
    else record("billing: contacts.create blocked without subscription", false, e.message);
  }

  // 9. COMPLETE ONBOARDING — required before CRUD works
  try {
    await convexMutation("auth/mutations:completeOnboarding", { plan: "STARTER" }, token);
    record("onboarding: completeOnboarding({plan:'STARTER'}) creates subscription", true);
  } catch (e) {
    record("onboarding: completeOnboarding", false, e.message);
  }

  // Re-check me query
  try {
    me = await convexQuery("auth/queries:me", {}, token);
    if (me?.hasCompletedOnboarding && me?.subscription) {
      record(
        `auth: after onboarding hasCompletedOnboarding=true, subscription.plan=${me.subscription.plan}`,
        true,
      );
    } else
      throw new Error(
        `hasCompletedOnboarding=${me?.hasCompletedOnboarding}, subscription=${!!me?.subscription}`,
      );
  } catch (e) {
    record("auth: me after onboarding", false, e.message);
  }

  // 10. DEFAULT DEAL STAGES (seeded by signup)
  let dealStages = [];
  try {
    const result = await convexQuery("dealStages/queries:list", {}, token);
    dealStages = unwrap(result);
    if (dealStages.length > 0)
      record(`dealStages: ${dealStages.length} default stages seeded`, true);
    else throw new Error("no stages returned");
  } catch (e) {
    record("dealStages: list returns seeded stages", false, e.message);
  }

  // 11. DEFAULT LEAD STAGES
  let leadStages = [];
  try {
    const result = await convexQuery("leadStages/queries:list", {}, token);
    leadStages = unwrap(result);
    if (leadStages.length > 0)
      record(`leadStages: ${leadStages.length} default stages seeded`, true);
    else throw new Error("no stages returned");
  } catch (e) {
    record("leadStages: list returns seeded stages", false, e.message);
  }

  // 12. CREATE CONTACT (should now work)
  let contactId = null;
  try {
    contactId = await convexMutation(
      "contacts/mutations:create",
      {
        name: "Test Contact",
        email: "contact@example.com",
        phone: "+1234567890",
        title: "VP of Sales",
      },
      token,
    );
    record(`contacts: create -> ${contactId}`, !!contactId);
  } catch (e) {
    record("contacts: create (after onboarding)", false, e.message);
  }

  // 13. LIST CONTACTS
  try {
    const list = await convexQuery("contacts/queries:listLegacy", {}, token);
    const arr = unwrap(list);
    record(`contacts: list returns ${arr.length} contact(s)`, arr.length >= 1);
  } catch (e) {
    record("contacts: list", false, e.message);
  }

  // 14. UPDATE CONTACT
  if (contactId) {
    try {
      await convexMutation("contacts/mutations:update", { id: contactId, title: "CEO" }, token);
      record("contacts: update", true);
    } catch (e) {
      record("contacts: update", false, e.message);
    }
  }

  // 15. CREATE ACCOUNT
  let accountId = null;
  try {
    accountId = await convexMutation(
      "accounts/mutations:create",
      {
        name: "Test Account",
        industry: "Software",
        website: "https://example.com",
        employeeCount: 100,
      },
      token,
    );
    record(`accounts: create -> ${accountId}`, !!accountId);
  } catch (e) {
    record("accounts: create", false, e.message);
  }

  // 16. LIST ACCOUNTS
  try {
    const list = await convexQuery("accounts/queries:list", {}, token);
    const arr = unwrap(list);
    record(`accounts: list returns ${arr.length} account(s)`, arr.length >= 1);
  } catch (e) {
    record("accounts: list", false, e.message);
  }

  // 17. CREATE DEAL
  let dealId = null;
  try {
    const firstStage = dealStages[0];
    if (firstStage && contactId) {
      dealId = await convexMutation(
        "deals/mutations:create",
        {
          name: "Test Deal",
          value: 50000,
          stageId: firstStage._id,
          contactId,
          expectedCloseDate: Date.now() + 30 * 24 * 60 * 60 * 1000,
        },
        token,
      );
      record(`deals: create -> ${dealId}`, !!dealId);
    } else throw new Error("missing stage or contact");
  } catch (e) {
    record("deals: create", false, e.message);
  }

  // 18. LIST DEALS
  try {
    const list = await convexQuery("deals/queries:list", {}, token);
    const arr = unwrap(list);
    record(`deals: list returns ${arr.length} deal(s)`, arr.length >= 1);
  } catch (e) {
    record("deals: list", false, e.message);
  }

  // 19. DASHBOARD STATS
  try {
    const stats = await convexQuery("dashboard/queries:stats", {}, token);
    if (stats && typeof stats.contacts === "number") {
      record(
        `dashboard: stats contacts=${stats.contacts}, deals.open=${stats.deals?.open}, pipeline.totalValue=${stats.pipeline?.totalValue}`,
        true,
      );
    } else throw new Error(`unexpected: ${JSON.stringify(stats)}`);
  } catch (e) {
    record("dashboard: stats", false, e.message);
  }

  // 20. DASHBOARD PIPELINE BY STAGE
  try {
    const result = await convexQuery("dashboard/queries:pipelineByStage", {}, token);
    if (Array.isArray(result))
      record(`dashboard: pipelineByStage returns ${result.length} stages`, true);
    else throw new Error(`unexpected: ${JSON.stringify(result)}`);
  } catch (e) {
    record("dashboard: pipelineByStage", false, e.message);
  }

  // 21. CREATE LEAD (using firstName/lastName per schema)
  let leadId = null;
  try {
    const firstStage = leadStages[0];
    if (firstStage) {
      leadId = await convexMutation(
        "leads/mutations:create",
        {
          firstName: "Lead",
          lastName: "Person",
          email: "lead@example.com",
          company: "Lead Co",
          stageId: firstStage._id,
        },
        token,
      );
      record(`leads: create -> ${leadId}`, !!leadId);
    } else throw new Error("no lead stages");
  } catch (e) {
    record("leads: create", false, e.message);
  }

  // 22. LIST LEADS
  try {
    const list = await convexQuery("leads/queries:list", {}, token);
    const arr = unwrap(list);
    record(`leads: list returns ${arr.length} lead(s)`, arr.length >= 1);
  } catch (e) {
    record("leads: list", false, e.message);
  }

  // 23. CREATE TASK
  let taskId = null;
  try {
    taskId = await convexMutation(
      "tasks/mutations:create",
      {
        title: "Follow up with Test Contact",
        priority: "HIGH",
        dueDate: Date.now() + 24 * 60 * 60 * 1000,
        ...(contactId ? { contactId } : {}),
      },
      token,
    );
    record(`tasks: create -> ${taskId}`, !!taskId);
  } catch (e) {
    record("tasks: create", false, e.message);
  }

  // 24. LIST TASKS
  try {
    const list = await convexQuery("tasks/queries:list", {}, token);
    const arr = unwrap(list);
    record(`tasks: list returns ${arr.length} task(s)`, arr.length >= 1);
  } catch (e) {
    record("tasks: list", false, e.message);
  }

  // 25. COMPLETE TASK
  if (taskId) {
    try {
      await convexMutation("tasks/mutations:complete", { id: taskId }, token);
      record("tasks: complete", true);
    } catch (e) {
      record("tasks: complete", false, e.message);
    }
  }

  // 26. LOG ACTIVITY (using subject per schema)
  try {
    const activityId = await convexMutation(
      "activities/mutations:create",
      {
        type: "CALL",
        subject: "Discovery call",
        ...(contactId ? { contactId } : {}),
      },
      token,
    );
    record(`activities: create -> ${activityId}`, !!activityId);
  } catch (e) {
    record("activities: create", false, e.message);
  }

  // 27. LIST ACTIVITIES
  try {
    const list = await convexQuery("activities/queries:list", {}, token);
    const arr = unwrap(list);
    record(`activities: list returns ${arr.length} activity(ies)`, arr.length >= 1);
  } catch (e) {
    record("activities: list", false, e.message);
  }

  // 28. NOTIFICATIONS
  try {
    const list = await convexQuery("notifications/queries:list", {}, token);
    const arr = unwrap(list);
    record(`notifications: list returns ${arr.length} notification(s)`, true);
  } catch (e) {
    record("notifications: list", false, e.message);
  }

  // 29. TEAMS
  try {
    const list = await convexQuery("teams/queries:list", {}, token);
    const arr = unwrap(list);
    record(`teams: list returns ${arr.length} team(s)`, true);
  } catch (e) {
    record("teams: list", false, e.message);
  }

  // 30. ROLES
  try {
    const list = await convexQuery("roles/queries:list", {}, token);
    const arr = unwrap(list);
    record(`roles: list returns ${arr.length} role(s)`, arr.length >= 3);
  } catch (e) {
    record("roles: list", false, e.message);
  }

  // 31. TAGS
  try {
    const list = await convexQuery("tags/queries:list", {}, token);
    const arr = unwrap(list);
    record(`tags: list returns ${arr.length} tag(s)`, true);
  } catch (e) {
    record("tags: list", false, e.message);
  }

  // 32. ORGANIZATION
  try {
    const org = await convexQuery("organization/queries:get", {}, token);
    record(`organization: get returns "${org?.name}"`, !!org?.name);
  } catch (e) {
    record("organization: get", false, e.message);
  }

  // 33. FORGOT PASSWORD
  try {
    const result = await convexMutation("auth/mutations:forgotPassword", { email: user.email });
    if (result?.message) record("auth: forgot-password sends/returns generic message", true);
    else throw new Error(JSON.stringify(result));
  } catch (e) {
    record("auth: forgot-password", false, e.message);
  }

  // 34. UPDATE CONTACT NOTES (heavier mutation)
  if (contactId) {
    try {
      await convexMutation(
        "contacts/mutations:update",
        {
          id: contactId,
          notes: "Notes added via E2E test",
        },
        token,
      );
      record("contacts: add notes", true);
    } catch (e) {
      record("contacts: add notes", false, e.message);
    }
  }

  // 35. SOFT DELETE CONTACT
  if (contactId) {
    try {
      await convexMutation("contacts/mutations:remove", { id: contactId }, token);
      record("contacts: soft-delete", true);
    } catch (e) {
      record("contacts: soft-delete", false, e.message);
    }
  }

  // Verify contact disappears from listing
  try {
    const list = await convexQuery("contacts/queries:listLegacy", {}, token);
    const arr = unwrap(list);
    const remaining = arr.find((c) => c.id === contactId || c._id === contactId);
    record(`contacts: deleted contact filtered from list (${arr.length} remaining)`, !remaining);
  } catch (e) {
    record("contacts: list after delete", false, e.message);
  }

  // Print summary
  console.log("");
  console.log(`Summary: ${pass} passed, ${fail} failed`);
  console.log("");
  if (fail > 0) {
    console.log("Failures:");
    for (const r of results) if (!r.ok) console.log(`  - ${r.name}: ${r.detail}`);
    process.exit(1);
  }
}

main().catch((e) => {
  console.error("Fatal:", e);
  process.exit(2);
});
