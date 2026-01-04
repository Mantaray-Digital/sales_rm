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
  }

  interface User {
    role: string;
    organizationId: string;
    teamId: string | null;
    accessToken: string;
  }
}

declare module 'next-auth/jwt' {
  interface JWT {
    id: string;
    role: string;
    organizationId: string;
    teamId: string | null;
    accessToken: string;
  }
}
