import { makeFunctionReference } from "convex/server";

import type { ActionCtx } from "../_generated/server";

/**
 * Identity endpoints for the Plato quotation builder.
 *
 * The builder holds no accounts. It asks here who someone is, so a sales
 * person has one login and removing them from this system removes their
 * ability to quote.
 *
 * Two deliberate properties:
 *
 *  • `request-code` answers the same way whether or not the address belongs to
 *    an account. An endpoint that says "no such user" is an account
 *    enumeration oracle, and this one is reachable from the internet.
 *  • The code never leaves this system in readable form. Only its hash is
 *    stored, and only a correct code returns a name.
 */

interface SalesUser {
  id: string;
  email: string;
  name: string;
  role: string;
  organizationId: string;
}

const findUserRef = makeFunctionReference<
  "query",
  { email: string },
  SalesUser | null
>("integrations/quotesAuth:findActiveUserByEmail");

const recentCountRef = makeFunctionReference<
  "query",
  { email: string; since: number },
  number
>("integrations/quotesAuth:recentCodeCount");

const storeCodeRef = makeFunctionReference<
  "mutation",
  { email: string; codeHash: string; expiresAt: number },
  null
>("integrations/quotesAuth:storeCode");

const consumeCodeRef = makeFunctionReference<
  "mutation",
  { email: string; codeHash: string },
  { ok: boolean; reason?: string }
>("integrations/quotesAuth:consumeCode");

const sendCodeEmailRef = makeFunctionReference<
  "action",
  { to: string; name: string; code: string; minutes: number },
  null
>("actions/email:sendQuotesLoginCode");

const CODE_TTL_MS = 10 * 60 * 1000;
const MAX_CODES_PER_HOUR = 5;

function json(body: object, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      "content-type": "application/json; charset=utf-8",
      "cache-control": "no-store",
    },
  });
}

function timingSafeEqual(left: string, right: string): boolean {
  let mismatch = left.length ^ right.length;
  const length = Math.max(left.length, right.length);
  for (let index = 0; index < length; index += 1) {
    mismatch |= (left.charCodeAt(index) || 0) ^ (right.charCodeAt(index) || 0);
  }
  return mismatch === 0;
}

/** Same Bearer pattern as the operating-layer export, including rotation. */
function authorized(request: Request): boolean {
  const header = request.headers.get("authorization");
  if (!header?.startsWith("Bearer ")) return false;
  const supplied = header.slice("Bearer ".length).trim();
  if (!supplied) return false;
  const accepted = [
    process.env.QUOTES_AUTH_SHARED_SECRET,
    process.env.QUOTES_AUTH_SHARED_SECRET_PREVIOUS,
  ].filter((secret): secret is string => Boolean(secret));
  return accepted.some((secret) => timingSafeEqual(supplied, secret));
}

function normaliseEmail(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const email = value.trim().toLowerCase();
  if (email.length < 3 || email.length > 254 || !email.includes("@")) return null;
  return email;
}

/** Six digits, uniformly drawn — `Math.random()` is not acceptable here. */
function generateCode(): string {
  const bytes = new Uint32Array(1);
  crypto.getRandomValues(bytes);
  return String(bytes[0] % 1_000_000).padStart(6, "0");
}

/**
 * Hash the code with the address mixed in, so a stolen hash cannot be replayed
 * against a different account and two users cannot collide on one digest.
 */
async function hashCode(email: string, code: string): Promise<string> {
  const data = new TextEncoder().encode(`${email}:${code}`);
  const digest = await crypto.subtle.digest("SHA-256", data);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

export async function handleRequestCode(
  ctx: ActionCtx,
  request: Request,
): Promise<Response> {
  if (!authorized(request)) return json({ error: "unauthorized" }, 401);

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return json({ error: "invalid_body" }, 400);
  }

  const email = normaliseEmail((body as { email?: unknown })?.email);
  if (!email) return json({ error: "invalid_email" }, 400);

  const user = (await ctx.runQuery(findUserRef, { email })) as SalesUser | null;

  // Answer identically whether or not the account exists. The delivered email
  // is the only signal, and only the real owner of the address sees it.
  if (user) {
    const sentRecently = (await ctx.runQuery(recentCountRef, {
      email,
      since: Date.now() - 60 * 60 * 1000,
    })) as number;

    if (sentRecently < MAX_CODES_PER_HOUR) {
      const code = generateCode();
      await ctx.runMutation(storeCodeRef, {
        email,
        codeHash: await hashCode(email, code),
        expiresAt: Date.now() + CODE_TTL_MS,
      });
      await ctx.runAction(sendCodeEmailRef, {
        to: email,
        name: user.name,
        code,
        minutes: Math.round(CODE_TTL_MS / 60000),
      });
    }
  }

  return json({ ok: true, expiresInSeconds: CODE_TTL_MS / 1000 });
}

export async function handleVerifyCode(
  ctx: ActionCtx,
  request: Request,
): Promise<Response> {
  if (!authorized(request)) return json({ error: "unauthorized" }, 401);

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return json({ error: "invalid_body" }, 400);
  }

  const payload = body as { email?: unknown; code?: unknown };
  const email = normaliseEmail(payload.email);
  const code = typeof payload.code === "string" ? payload.code.trim() : "";
  if (!email || !/^\d{6}$/.test(code)) {
    return json({ ok: false, reason: "invalid_request" }, 400);
  }

  const result = (await ctx.runMutation(consumeCodeRef, {
    email,
    codeHash: await hashCode(email, code),
  })) as { ok: boolean; reason?: string };

  if (!result.ok) return json({ ok: false, reason: result.reason ?? "mismatch" });

  // Re-read the account after the code is proven: it may have been
  // deactivated between requesting the code and redeeming it.
  const user = (await ctx.runQuery(findUserRef, { email })) as SalesUser | null;
  if (!user) return json({ ok: false, reason: "inactive" });

  return json({
    ok: true,
    user: { email: user.email, name: user.name, role: user.role },
  });
}
