/**
 * Type definitions for Contacts & Accounts module
 * Replaces `any` types throughout ContactsAccountsClient
 */

import type { Id, Doc } from "@/convex/_generated/dataModel";

// ===========================================
// CONTACT TYPES
// ===========================================

export type ContactStatus = "LEAD" | "PROSPECT" | "CLIENT" | "INACTIVE";

export interface ContactOwner {
  _id: Id<"users">;
  name: string;
  email?: string;
  avatarUrl?: string | null;
}

export interface ContactAccount {
  _id: Id<"accounts">;
  name: string;
}

export interface ContactTag {
  _id: Id<"tags">;
  name: string;
  color: string;
}

export interface Contact {
  _id: Id<"contacts">;
  id: string; // Alias for _id used in UI
  organizationId: Id<"organizations">;
  ownerId: Id<"users">;
  accountId?: Id<"accounts">;
  leadSourceId?: Id<"leadSources">;
  name: string;
  email?: string;
  phone?: string;
  title?: string;
  avatarUrl?: string;
  status: ContactStatus;
  isPrimary: boolean;
  linkedinUrl?: string;
  twitterUrl?: string;
  notes?: string;
  createdAt: number;
  updatedAt: number;
  deletedAt?: number;
  // Enriched fields from query
  owner?: ContactOwner | null;
  account?: ContactAccount | null;
  tags?: ContactTag[];
}

export interface ContactWithRelations extends Contact {
  deals?: DealSummary[];
  activities?: ActivitySummary[];
  tasks?: TaskSummary[];
}

// ===========================================
// ACCOUNT TYPES
// ===========================================

export interface Account {
  _id: Id<"accounts">;
  id: string; // Alias for _id used in UI
  organizationId: Id<"organizations">;
  ownerId: Id<"users">;
  name: string;
  industry?: string;
  website?: string;
  phone?: string;
  addressStreet?: string;
  addressCity?: string;
  addressState?: string;
  addressZip?: string;
  addressCountry?: string;
  employeeCount?: number;
  annualRevenue?: number;
  healthScore?: number;
  healthScoreUpdatedAt?: number;
  notes?: string;
  createdAt: number;
  updatedAt: number;
  deletedAt?: number;
  // Enriched fields
  owner?: ContactOwner | null;
  tags?: ContactTag[];
}

// ===========================================
// TAG TYPES
// ===========================================

export interface Tag {
  _id: Id<"tags">;
  id: string; // Alias for _id used in UI
  organizationId: Id<"organizations">;
  name: string;
  color: string;
  createdAt: number;
}

export interface CreateTagData {
  name: string;
  color: string;
}

export interface UpdateTagData {
  name: string;
  color: string;
}

// ===========================================
// LEAD SOURCE TYPES
// ===========================================

export interface LeadSource {
  _id: Id<"leadSources">;
  id: string; // Alias for _id used in UI
  organizationId: Id<"organizations">;
  name: string;
  type: string;
  createdAt: number;
}

// ===========================================
// DEAL TYPES (for related data)
// ===========================================

export type DealStatus = "OPEN" | "WON" | "LOST";
export type Temperature = "HOT" | "WARM" | "COLD";
export type Priority = "HIGH" | "MEDIUM" | "LOW";

export interface DealStage {
  _id: Id<"dealStages">;
  name: string;
}

export interface DealSummary {
  _id: Id<"deals">;
  id: string;
  name: string;
  value: number;
  status: DealStatus;
  stage?: DealStage | null;
  contactId?: Id<"contacts">;
  accountId?: Id<"accounts">;
}

// ===========================================
// ACTIVITY TYPES (for related data)
// ===========================================

export type ActivityType =
  | "CALL"
  | "EMAIL"
  | "MEETING"
  | "NOTE"
  | "STAGE_CHANGE"
  | "VALUE_CHANGE"
  | "DEAL_WON"
  | "DEAL_LOST"
  | "DEAL_CREATED"
  | "STATUS_CHANGE"
  | "DEAL_REOPENED"
  | "LEAD_CREATED"
  | "LEAD_SNOOZED"
  | "LEAD_LOST"
  | "LEAD_CONVERTED_TO_CONTACT"
  | "LEAD_CONVERTED_TO_DEAL"
  | "TASK_CREATED";

export type Outcome = "POSITIVE" | "NEUTRAL" | "NEGATIVE";

export interface ActivitySummary {
  _id: Id<"activities">;
  id: string;
  type: ActivityType;
  subject: string;
  description?: string;
  outcome?: Outcome;
  duration?: number;
  occurredAt: number;
  contactId?: Id<"contacts">;
  accountId?: Id<"accounts">;
  dealId?: Id<"deals">;
}

// ===========================================
// TASK TYPES (for related data)
// ===========================================

export type TaskStatus = "TODO" | "IN_PROGRESS" | "COMPLETED";

export interface TaskSummary {
  _id: Id<"tasks">;
  id: string;
  title: string;
  description?: string;
  dueDate?: number;
  priority: Priority;
  status: TaskStatus;
  contactId?: Id<"contacts">;
  accountId?: Id<"accounts">;
  dealId?: Id<"deals">;
}

// ===========================================
// PAGINATION TYPES
// ===========================================

export interface PaginationMeta {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface PaginatedResponse<T> {
  data: T[];
  meta: PaginationMeta;
}

export interface CursorPaginatedResponse<T> {
  page: T[];
  isDone: boolean;
  continueCursor: string | null;
}

// ===========================================
// FILTER TYPES
// ===========================================

export interface ContactFilters {
  search?: string;
  status?: ContactStatus;
  accountId?: Id<"accounts">;
  ownerId?: Id<"users">;
  tagId?: Id<"tags">;
}

export interface AccountFilters {
  search?: string;
  industry?: string;
  ownerId?: Id<"users">;
  tagId?: Id<"tags">;
  healthScoreMin?: number;
  healthScoreMax?: number;
}

// ===========================================
// PROPS TYPES (for ContactsAccountsClient)
// ===========================================

export interface ContactsAccountsClientProps {
  contacts: Contact[];
  accounts: Account[];
  tags: Tag[];
  leadSources: LeadSource[];
  activities: ActivitySummary[];
  deals: DealSummary[];
  activeTab?: "contacts" | "accounts";
  viewMode?: "table" | "grid";
  initialContactId?: string | null;
  onDataChange?: () => void;
}

// ===========================================
// CREATE/UPDATE DATA TYPES
// ===========================================

export interface CreateContactData {
  name: string;
  email?: string;
  phone?: string;
  title?: string;
  status?: ContactStatus;
  accountId?: Id<"accounts">;
  leadSourceId?: Id<"leadSources">;
  notes?: string;
  linkedinUrl?: string;
  twitterUrl?: string;
  isPrimary?: boolean;
  tagIds?: Id<"tags">[];
}

export interface UpdateContactData extends Partial<CreateContactData> {}

export interface CreateAccountData {
  name: string;
  industry?: string;
  website?: string;
  phone?: string;
  address?: string;
  city?: string;
  state?: string;
  country?: string;
  postalCode?: string;
  notes?: string;
}

export interface UpdateAccountData extends Partial<CreateAccountData> {
  tagIds?: Id<"tags">[];
}

// ===========================================
// OPERATION RESULT TYPES
// ===========================================

export interface OperationResult {
  success: boolean;
  error?: string;
}
