import { cronJobs } from "convex/server";
import { internal } from "../_generated/api";

const crons = cronJobs();

crons.interval(
  "process task reminders",
  { minutes: 5 },
  internal.jobs.tasks.processReminders
);

crons.interval(
  "process task escalations",
  { minutes: 15 },
  internal.jobs.tasks.processEscalations
);

crons.interval(
  "process overdue tasks",
  { hours: 1 },
  internal.jobs.tasks.processOverdue
);

crons.interval(
  "process email sequences",
  { minutes: 5 },
  internal.jobs.sequences.processScheduledEmails
);

crons.interval(
  "cleanup expired sessions",
  { hours: 6 },
  internal.jobs.cleanup.expiredSessions
);

crons.interval(
  "cleanup expired invitations",
  { hours: 24 },
  internal.jobs.cleanup.expiredInvitations
);

export default crons;
