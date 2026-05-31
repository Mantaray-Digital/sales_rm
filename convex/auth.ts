import { ConvexCredentials } from "@convex-dev/auth/providers/ConvexCredentials";
import { convexAuth } from "@convex-dev/auth/server";
import { makeFunctionReference } from "convex/server";
import { ConvexError } from "convex/values";
import bcrypt from "bcryptjs";
import type { Id } from "./_generated/dataModel";
import { validatePasswordStrength } from "./lib/utils";

// Use makeFunctionReference to avoid TS2589 "excessively deep" error caused by
// FilterApi recursively traversing 59 tables when resolving `internal.*` types.
const getUserByEmailRef = makeFunctionReference<"query", { email: string }>(
  "auth/queries:getUserByEmail"
);
const createUserWithOrgRef = makeFunctionReference<
  "mutation",
  { email: string; name: string; passwordHash: string; organizationName: string },
  { userId: string }
>("auth/mutations:createUserWithOrg");
const updateLastLoginRef = makeFunctionReference<
  "mutation",
  { userId: Id<"users"> }
>("auth/mutations:updateLastLogin");
const checkLoginRateLimitRef = makeFunctionReference<
  "mutation",
  { email: string }
>("auth/mutations:checkLoginRateLimit");
const recordFailedLoginRef = makeFunctionReference<
  "mutation",
  { email: string }
>("auth/mutations:recordFailedLogin");
const checkRegisterRateLimitRef = makeFunctionReference<
  "mutation",
  { email: string }
>("auth/mutations:checkRegisterRateLimit");

const BCRYPT_COST = 12;

export const { auth, signIn, signOut, store, isAuthenticated } = convexAuth({
  providers: [
    ConvexCredentials({
      id: "password",
      authorize: async (credentials, ctx) => {
        const flow = credentials.flow as string;
        const email = (credentials.email as string).toLowerCase().trim();
        const password = credentials.password as string;

        if (flow === "signUp") {
          const name = credentials.name as string;
          const organizationName = credentials.organizationName as string | undefined;

          // Enforce password policy server-side — client checks can be bypassed
          // by calling the auth endpoint directly.
          const passwordError = validatePasswordStrength(password);
          if (passwordError) {
            throw new ConvexError({ kind: "WEAK_PASSWORD", message: passwordError });
          }

          await ctx.runMutation(checkRegisterRateLimitRef, { email });

          // Check if user already exists
          const existingUser = await ctx.runQuery(
            getUserByEmailRef,
            { email }
          );
          if (existingUser) {
            throw new ConvexError({
              kind: "EMAIL_TAKEN",
              message: "An account with this email already exists.",
            });
          }

          // Create org + user + default roles/stages
          const result = await ctx.runMutation(
            createUserWithOrgRef,
            {
              email,
              name,
              passwordHash: bcrypt.hashSync(password, BCRYPT_COST),
              organizationName: organizationName || `${name}'s Organization`,
            }
          );

          return { userId: result.userId };
        }

        if (flow === "signIn") {
          // Rate-limit attempts BEFORE we hit the DB or bcrypt to keep brute
          // force cheap to defend against.
          await ctx.runMutation(checkLoginRateLimitRef, { email });

          // Look up user by email
          const user = await ctx.runQuery(
            getUserByEmailRef,
            { email }
          );
          if (!user || !user.passwordHash) {
            await ctx.runMutation(recordFailedLoginRef, { email });
            throw new ConvexError({
              kind: "INVALID_CREDENTIALS",
              message: "Invalid email or password.",
            });
          }

          // Verify password against stored bcrypt hash
          if (!bcrypt.compareSync(password, user.passwordHash)) {
            await ctx.runMutation(recordFailedLoginRef, { email });
            throw new ConvexError({
              kind: "INVALID_CREDENTIALS",
              message: "Invalid email or password.",
            });
          }

          // Update last login timestamp
          await ctx.runMutation(
            updateLastLoginRef,
            { userId: user._id }
          );

          return { userId: user._id };
        }

        throw new ConvexError({
          kind: "INVALID_FLOW",
          message: "Invalid authentication flow.",
        });
      },
    }),
  ],
});
