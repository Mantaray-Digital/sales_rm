import { auth } from '@/auth';
import { redirect } from 'next/navigation';
import { NotificationsClient } from './NotificationsClient';

export default async function NotificationsPage() {
  const session = await auth();

  if (!session?.user) {
    redirect('/signin');
  }

  return <NotificationsClient />;
}
