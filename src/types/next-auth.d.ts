import { DefaultSession } from 'next-auth';

declare module 'next-auth' {
  interface Session {
    user: {
      id: string;
      role: string;
      organizationId: string;
      teamId: string | null;
    } & DefaultSession['user'];
    accessToken: string;
    error?: string;
  }

  interface User {
    role: string;
    organizationId: string;
    teamId: string | null;
    accessToken: string;
    refreshToken: string;
    expiresAt: number;
  }
}

declare module 'next-auth/jwt' {
  interface JWT {
    id: string;
    role: string;
    organizationId: string;
    teamId: string | null;
    accessToken: string;
    refreshToken?: string;
    expiresAt?: number;
    error?: string;
  }
}
