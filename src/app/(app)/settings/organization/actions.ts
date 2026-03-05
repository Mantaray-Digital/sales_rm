'use server';

export interface Organization {
  id: string;
  name: string;
  timezone: string;
  currency: string;
  dateFormat: string;
  plan: string;
  status: string;
  userLimit: number;
  logoUrl: string | null;
  createdAt: string;
  _count: {
    users: number;
    teams: number;
  };
}

export interface UpdateOrganizationData {
  name?: string;
  timezone?: string;
  currency?: string;
  dateFormat?: string;
  logoUrl?: string | null;
}

export async function getOrganization(): Promise<Organization> {
  const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/organization`, {
    cache: 'no-store',
  });

  if (!res.ok) {
    throw new Error('Failed to fetch organization');
  }

  return res.json();
}

export async function updateOrganization(
  data: UpdateOrganizationData
): Promise<{ success: boolean; organization?: Organization; error?: string }> {
  try {
    const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/organization`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(data),
    });

    if (!res.ok) {
      const error = await res.json();
      return { success: false, error: error.message || 'Failed to update organization' };
    }

    const organization = await res.json();
    return { success: true, organization };
  } catch {
    return { success: false, error: 'Failed to update organization' };
  }
}
