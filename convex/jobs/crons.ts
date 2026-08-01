import { cronJobs, makeFunctionReference } from "convex/server";

// Use makeFunctionReference to avoid TS2589 "excessively deep" error caused by
// FilterApi recursively traversing 59 tables when resolving `internal.*` types.
const processRemindersRef = makeFunctionReference<"mutation">("jobs/tasks:processReminders");
const processEscalationsRef = makeFunctionReference<"mutation">("jobs/tasks:processEscalations");
const processOverdueRef = makeFunctionReference<"mutation">("jobs/tasks:processOverdue");
const processScheduledEmailsRef = makeFunctionReference<"mutation">("jobs/sequences:processScheduledEmails");
const expiredSessionsRef = makeFunctionReference<"mutation">("jobs/cleanup:expiredSessions");
const expiredInvitationsRef = makeFunctionReference<"mutation">("jobs/cleanup:expiredInvitations");
const sweepOperatingLayerDeliveriesRef = makeFunctionReference<"mutation">(
  "integrations/operatingLayer:sweepDueDeliveries",
);
const crons = cronJobs();

crons.interval(
  "process task reminders",
  { minutes: 5 },
  processRemindersRef
);

crons.interval(
  "process task escalations",
  { minutes: 15 },
  processEscalationsRef
);

crons.interval(
  "process overdue tasks",
  { hours: 1 },
  processOverdueRef
);

crons.interval(
  "process email sequences",
  { minutes: 5 },
  processScheduledEmailsRef
);

crons.interval(
  "cleanup expired sessions",
  { hours: 6 },
  expiredSessionsRef
);

crons.interval(
  "cleanup expired invitations",
  { hours: 24 },
  expiredInvitationsRef
);

crons.interval(
  "deliver Operating Layer outbox",
  { minutes: 1 },
  sweepOperatingLayerDeliveriesRef,
);

export default crons;
