import { auth } from '@/auth';
import { redirect } from 'next/navigation';
import { OrganizationSettingsClient } from './OrganizationSettingsClient';
import { getOrganization } from './actions';

export default async function OrganizationSettingsPage() {
  const session = await auth();

  if (!session?.user) {
    redirect('/signin');
  }

  const org = await getOrganization();
  const userRole = (session.user as any).role || 'REP';

  return <OrganizationSettingsClient initialOrg={org} userRole={userRole} />;
}
