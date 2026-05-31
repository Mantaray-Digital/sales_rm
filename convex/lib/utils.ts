import { Id, Doc } from "../_generated/dataModel";
import { QueryCtx, MutationCtx } from "../_generated/server";

export type UserRole = "ADMIN" | "MANAGER" | "REP";

export interface AuthUser {
  _id: Id<"users">;
  organizationId: Id<"organizations">;
  teamId?: Id<"teams">;
  role: UserRole;
  customRoleId?: Id<"roles">;
  isOwner: boolean;
  email: string;
  name: string;
}

export interface PaginationParams {
  page?: number;
  limit?: number;
}

export interface PaginatedResponse<T> {
  data: T[];
  meta: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
}

export function paginate<T>(
  items: T[],
  total: number,
  page: number = 1,
  limit: number = 20
): PaginatedResponse<T> {
  return {
    data: items,
    meta: {
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    },
  };
}

export function paginateArray<T>(
  items: T[],
  page: number = 1,
  limit: number = 20
): PaginatedResponse<T> {
  const start = (page - 1) * limit;
  const paginatedItems = items.slice(start, start + limit);
  return paginate(paginatedItems, items.length, page, limit);
}

// Cryptographically secure random token (hex). Never use Math.random() for
// secrets — it is not a CSPRNG.
export function generateToken(length: number = 32): string {
  const array = new Uint8Array(length);
  crypto.getRandomValues(array);
  return Array.from(array, (byte) => byte.toString(16).padStart(2, "0")).join("");
}

/**
 * Server-side password policy: ≥8 chars with upper, lower, and a digit.
 * Returns an error message, or null when the password is acceptable.
 * This is the security boundary — client-side checks can be bypassed.
 */
export function validatePasswordStrength(password: string): string | null {
  if (password.length < 8) {
    return "Password must be at least 8 characters long";
  }
  const hasUpperCase = /[A-Z]/.test(password);
  const hasLowerCase = /[a-z]/.test(password);
  const hasNumber = /\d/.test(password);
  if (!hasUpperCase || !hasLowerCase || !hasNumber) {
    return "Password must contain at least one uppercase letter, one lowercase letter, and one number";
  }
  return null;
}

export function isNotDeleted<T extends { deletedAt?: number }>(item: T | null): item is T {
  return item !== null && item.deletedAt === undefined;
}

export async function softDelete(
  ctx: MutationCtx,
  table: string,
  id: Id<any>
): Promise<void> {
  await (ctx.db as any).patch(id, { deletedAt: Date.now() });
}
