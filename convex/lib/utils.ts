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

export function generateToken(length: number = 32): string {
  const chars = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  let token = '';
  for (let i = 0; i < length * 2; i++) {
    token += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return token;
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
