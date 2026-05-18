'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { usePermissions } from '@/hooks/convex/usePermissions';
import { useOrganization, useUpdateOrganization } from '@/hooks/convex/useOrganization';
import {
  Building2,
  Globe,
  DollarSign,
  Calendar,
  Users,
  Crown,
  Save,
  Loader2,
  CheckCircle,
} from 'lucide-react';

const TIMEZONES = [
  { value: 'UTC', label: 'UTC' },
  { value: 'America/New_York', label: 'Eastern Time (ET)' },
  { value: 'America/Chicago', label: 'Central Time (CT)' },
  { value: 'America/Denver', label: 'Mountain Time (MT)' },
  { value: 'America/Los_Angeles', label: 'Pacific Time (PT)' },
  { value: 'Europe/London', label: 'London (GMT)' },
  { value: 'Europe/Paris', label: 'Paris (CET)' },
  { value: 'Asia/Dubai', label: 'Dubai (GST)' },
  { value: 'Asia/Singapore', label: 'Singapore (SGT)' },
  { value: 'Asia/Tokyo', label: 'Tokyo (JST)' },
  { value: 'Australia/Sydney', label: 'Sydney (AEST)' },
  { value: 'Africa/Cairo', label: 'Cairo (EET)' },
];

const CURRENCIES = [
  { value: 'USD', label: 'USD ($)', symbol: '$' },
  { value: 'EUR', label: 'EUR (€)', symbol: '€' },
  { value: 'GBP', label: 'GBP (£)', symbol: '£' },
  { value: 'AED', label: 'AED (د.إ)', symbol: 'د.إ' },
  { value: 'SAR', label: 'SAR (﷼)', symbol: '﷼' },
  { value: 'EGP', label: 'EGP (E£)', symbol: 'E£' },
  { value: 'CAD', label: 'CAD (C$)', symbol: 'C$' },
  { value: 'AUD', label: 'AUD (A$)', symbol: 'A$' },
  { value: 'JPY', label: 'JPY (¥)', symbol: '¥' },
  { value: 'CNY', label: 'CNY (¥)', symbol: '¥' },
  { value: 'INR', label: 'INR (₹)', symbol: '₹' },
];

const DATE_FORMATS = [
  { value: 'MM/DD/YYYY', label: 'MM/DD/YYYY (US)' },
  { value: 'DD/MM/YYYY', label: 'DD/MM/YYYY (EU)' },
  { value: 'YYYY-MM-DD', label: 'YYYY-MM-DD (ISO)' },
  { value: 'DD.MM.YYYY', label: 'DD.MM.YYYY (DE)' },
];

const PLAN_BADGES: Record<string, { bg: string; text: string }> = {
  FREE: { bg: 'bg-zinc-100 dark:bg-zinc-800', text: 'text-zinc-600 dark:text-zinc-400' },
  PRO: { bg: 'bg-blue-100 dark:bg-blue-950/30', text: 'text-blue-600 dark:text-blue-400' },
  ENTERPRISE: { bg: 'bg-purple-100 dark:bg-purple-950/30', text: 'text-purple-600 dark:text-purple-400' },
};

export default function OrganizationSettingsPage() {
  const router = useRouter();
  const { user, canManageSettings, isLoading: permissionsLoading } = usePermissions();
  const organization = useOrganization();
  const { updateOrganization, isLoading: saving } = useUpdateOrganization();

  const [form, setForm] = useState({
    name: '',
    timezone: 'UTC',
    currency: 'USD',
    dateFormat: 'MM/DD/YYYY',
  });
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [initialized, setInitialized] = useState(false);

  useEffect(() => {
    if (user === null && !permissionsLoading) {
      router.push('/signin');
    }
  }, [user, permissionsLoading, router]);

  useEffect(() => {
    if (organization && !initialized) {
      setForm({
        name: organization.name,
        timezone: organization.timezone,
        currency: organization.currency,
        dateFormat: organization.dateFormat,
      });
      setInitialized(true);
    }
  }, [organization, initialized]);

  const canEdit = canManageSettings();

  const hasChanges = organization ? (
    form.name !== organization.name ||
    form.timezone !== organization.timezone ||
    form.currency !== organization.currency ||
    form.dateFormat !== organization.dateFormat
  ) : false;

  const handleSave = async () => {
    if (!hasChanges || !organization) return;

    setError(null);
    setSaved(false);

    const result = await updateOrganization({
      name: form.name !== organization.name ? form.name : undefined,
      timezone: form.timezone !== organization.timezone ? form.timezone : undefined,
      currency: form.currency !== organization.currency ? form.currency : undefined,
      dateFormat: form.dateFormat !== organization.dateFormat ? form.dateFormat : undefined,
    });

    if (!result.success) {
      setError(result.error || 'Failed to save');
    } else {
      setSaved(true);
      setTimeout(() => setSaved(false), 3000);
    }
  };

  if (permissionsLoading || organization === undefined) {
    return (
      <div className="min-h-screen bg-zinc-50 dark:bg-zinc-950 flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-orange-500"></div>
      </div>
    );
  }

  if (user === null) {
    return null;
  }

  const planBadge = PLAN_BADGES[organization?.plan || 'FREE'] || PLAN_BADGES.FREE;

  return (
    <div className="min-h-screen bg-zinc-50 dark:bg-zinc-950">
      <div className="bg-white dark:bg-zinc-900 border-b border-zinc-200 dark:border-zinc-800">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 py-6 pl-16 lg:pl-6">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="min-w-0 flex-1">
              <h1 className="text-2xl font-bold text-zinc-900 dark:text-zinc-100 flex items-center gap-3">
                <Building2 className="w-6 h-6 text-orange-500 flex-shrink-0" />
                <span className="truncate">Organization Settings</span>
              </h1>
              <p className="text-sm text-zinc-600 dark:text-zinc-400 mt-1">
                Manage your organization&apos;s profile and preferences
              </p>
            </div>
            {canEdit && hasChanges && (
              <button
                onClick={handleSave}
                disabled={saving}
                className="self-start px-4 py-2 bg-orange-500 hover:bg-orange-600 disabled:opacity-50 text-white rounded-lg text-sm font-medium flex items-center gap-2 whitespace-nowrap flex-shrink-0"
              >
                {saving ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Saving...
                  </>
                ) : saved ? (
                  <>
                    <CheckCircle className="w-4 h-4" />
                    Saved
                  </>
                ) : (
                  <>
                    <Save className="w-4 h-4" />
                    Save Changes
                  </>
                )}
              </button>
            )}
          </div>
        </div>
      </div>

      <div className="max-w-3xl mx-auto px-6 py-6 space-y-6">
        {error && (
          <div className="p-4 bg-red-50 dark:bg-red-950/20 text-red-600 dark:text-red-400 rounded-xl">
            {error}
          </div>
        )}

        <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-6">
          <h2 className="text-lg font-semibold text-zinc-900 dark:text-zinc-100 mb-4 flex items-center gap-2">
            <Crown className="w-5 h-5 text-orange-500" />
            Current Plan
          </h2>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <span className={`px-3 py-1.5 rounded-full text-sm font-medium ${planBadge.bg} ${planBadge.text}`}>
                {organization?.plan || 'FREE'}
              </span>
              <div className="text-sm text-zinc-600 dark:text-zinc-400">
                <span className="font-medium text-zinc-900 dark:text-zinc-100">{organization?._count?.users ?? 0}</span> of{' '}
                <span className="font-medium text-zinc-900 dark:text-zinc-100">{organization?.userLimit ?? 10}</span> users
              </div>
            </div>
            <div className="flex items-center gap-4 text-sm text-zinc-600 dark:text-zinc-400">
              <div className="flex items-center gap-1.5">
                <Users className="w-4 h-4" />
                {organization?._count?.teams ?? 0} teams
              </div>
            </div>
          </div>
        </div>

        <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-6">
          <h2 className="text-lg font-semibold text-zinc-900 dark:text-zinc-100 mb-4">
            Organization Details
          </h2>
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-1">
                Organization Name
              </label>
              <input
                type="text"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                disabled={!canEdit}
                className="w-full px-4 py-2.5 bg-white dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 rounded-lg disabled:opacity-60 disabled:cursor-not-allowed"
                placeholder="Your Company"
              />
            </div>
          </div>
        </div>

        <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-6">
          <h2 className="text-lg font-semibold text-zinc-900 dark:text-zinc-100 mb-4">
            Regional Settings
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-1 flex items-center gap-1.5">
                <Globe className="w-4 h-4" />
                Timezone
              </label>
              <select
                value={form.timezone}
                onChange={(e) => setForm({ ...form, timezone: e.target.value })}
                disabled={!canEdit}
                className="w-full px-4 py-2.5 bg-white dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 rounded-lg disabled:opacity-60 disabled:cursor-not-allowed"
              >
                {TIMEZONES.map((tz) => (
                  <option key={tz.value} value={tz.value}>
                    {tz.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-1 flex items-center gap-1.5">
                <DollarSign className="w-4 h-4" />
                Currency
              </label>
              <select
                value={form.currency}
                onChange={(e) => setForm({ ...form, currency: e.target.value })}
                disabled={!canEdit}
                className="w-full px-4 py-2.5 bg-white dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 rounded-lg disabled:opacity-60 disabled:cursor-not-allowed"
              >
                {CURRENCIES.map((c) => (
                  <option key={c.value} value={c.value}>
                    {c.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-1 flex items-center gap-1.5">
                <Calendar className="w-4 h-4" />
                Date Format
              </label>
              <select
                value={form.dateFormat}
                onChange={(e) => setForm({ ...form, dateFormat: e.target.value })}
                disabled={!canEdit}
                className="w-full px-4 py-2.5 bg-white dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 rounded-lg disabled:opacity-60 disabled:cursor-not-allowed"
              >
                {DATE_FORMATS.map((df) => (
                  <option key={df.value} value={df.value}>
                    {df.label}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {!canEdit && (
          <div className="text-center text-sm text-zinc-500 py-4">
            You don&apos;t have permission to modify these settings.
          </div>
        )}
      </div>
    </div>
  );
}
