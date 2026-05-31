import type { Metadata } from 'next';
import { AppLayoutClient } from './AppLayoutClient';

// Authenticated app surface must never be indexed (private customer data).
export const metadata: Metadata = {
  robots: { index: false, follow: false, nocache: true },
};

export default function AppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <AppLayoutClient>{children}</AppLayoutClient>;
}
