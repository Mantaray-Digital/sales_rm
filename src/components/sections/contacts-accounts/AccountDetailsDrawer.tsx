'use client';

import { useState } from 'react';
import {
  X,
  Globe,
  Phone,
  MapPin,
  Calendar,
  Edit,
  Trash2,
  ExternalLink,
  Users,
  DollarSign,
  TrendingUp,
  Building2,
  Briefcase,
  Mail,
  Heart,
} from 'lucide-react';

interface Account {
  id: string;
  name: string;
  industry?: string;
  website?: string;
  phone?: string;
  addressStreet?: string;
  addressCity?: string;
  addressState?: string;
  addressZip?: string;
  addressCountry?: string;
  employeeCount?: number;
  annualRevenue?: number;
  healthScore?: number;
  createdAt: string;
  updatedAt: string;
  owner?: {
    name: string;
    avatarUrl?: string;
  };
  tags?: Array<{ tag: { id: string; name: string; color: string } }>;
}

interface Contact {
  id: string;
  name: string;
  email: string;
  phone?: string;
  title?: string;
  isPrimary?: boolean;
  avatarUrl?: string;
}

interface Deal {
  id: string;
  name: string;
  value: number;
  stage?: { name: string; color?: string };
  probability: number;
  expectedCloseDate?: string;
}

interface AccountDetailsDrawerProps {
  isOpen: boolean;
  account: Account | null;
  contacts?: Contact[];
  deals?: Deal[];
  onClose: () => void;
  onEdit: (account: Account) => void;
  onDelete: (id: string) => void;
  onViewContact?: (id: string) => void;
}

type TabType = 'overview' | 'contacts' | 'deals';

const HEALTH_COLORS: Record<number, string> = {
  1: 'bg-red-100 text-red-800 dark:bg-red-950/30 dark:text-red-400',
  2: 'bg-orange-100 text-orange-800 dark:bg-orange-950/30 dark:text-orange-400',
  3: 'bg-amber-100 text-amber-800 dark:bg-amber-950/30 dark:text-amber-400',
  4: 'bg-lime-100 text-lime-800 dark:bg-lime-950/30 dark:text-lime-400',
  5: 'bg-green-100 text-green-800 dark:bg-green-950/30 dark:text-green-400',
};

const HEALTH_LABELS: Record<number, string> = {
  1: 'At Risk',
  2: 'Needs Attention',
  3: 'Fair',
  4: 'Good',
  5: 'Excellent',
};

export function AccountDetailsDrawer({
  isOpen,
  account,
  contacts = [],
  deals = [],
  onClose,
  onEdit,
  onDelete,
  onViewContact,
}: AccountDetailsDrawerProps) {
  const [activeTab, setActiveTab] = useState<TabType>('overview');

  if (!isOpen || !account) return null;

  const getInitials = (name: string) => {
    return name
      .split(' ')
      .map((n) => n[0])
      .join('')
      .toUpperCase()
      .slice(0, 2);
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  };

  const formatCurrency = (value: number) => {
    if (value >= 1000000) {
      return `$${(value / 1000000).toFixed(1)}M`;
    }
    if (value >= 1000) {
      return `$${(value / 1000).toFixed(0)}K`;
    }
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(value);
  };

  const formatAddress = () => {
    const parts = [
      account.addressStreet,
      account.addressCity,
      account.addressState,
      account.addressZip,
      account.addressCountry,
    ].filter(Boolean);
    return parts.length > 0 ? parts.join(', ') : null;
  };

  const tabs: Array<{ id: TabType; label: string; count?: number }> = [
    { id: 'overview', label: 'Overview' },
    { id: 'contacts', label: 'Contacts', count: contacts.length },
    { id: 'deals', label: 'Deals', count: deals.length },
  ];

  const totalDealValue = deals.reduce((sum, deal) => sum + deal.value, 0);

  return (
    <>
      {/* Backdrop */}
      <div
        className="fixed inset-0 z-40 bg-black/30 backdrop-blur-sm"
        onClick={onClose}
      />

      {/* Drawer */}
      <div className="fixed inset-y-0 right-0 z-50 w-full max-w-lg bg-white dark:bg-zinc-900 shadow-2xl flex flex-col">
        {/* Header */}
        <div className="flex items-start justify-between p-6 border-b border-zinc-200 dark:border-zinc-800">
          <div className="flex items-start gap-4">
            {/* Avatar */}
            <div className="w-16 h-16 rounded-xl bg-gradient-to-br from-blue-400 to-blue-600 flex items-center justify-center text-white text-xl font-semibold">
              {getInitials(account.name)}
            </div>

            <div className="flex-1 min-w-0">
              <h2 className="text-xl font-semibold text-zinc-900 dark:text-zinc-100 truncate">
                {account.name}
              </h2>
              {account.industry && (
                <p className="text-sm text-zinc-600 dark:text-zinc-400">
                  {account.industry}
                </p>
              )}
              {account.healthScore && (
                <div className="mt-2">
                  <span
                    className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium ${
                      HEALTH_COLORS[account.healthScore] || HEALTH_COLORS[3]
                    }`}
                  >
                    <Heart className="w-3 h-3" />
                    {HEALTH_LABELS[account.healthScore] || 'Unknown'}
                  </span>
                </div>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => onEdit(account)}
              className="p-2 hover:bg-zinc-100 dark:hover:bg-zinc-800 rounded-lg transition-colors"
              title="Edit account"
            >
              <Edit className="w-5 h-5 text-zinc-600 dark:text-zinc-400" />
            </button>
            <button
              onClick={() => onDelete(account.id)}
              className="p-2 hover:bg-red-100 dark:hover:bg-red-950/30 rounded-lg transition-colors"
              title="Delete account"
            >
              <Trash2 className="w-5 h-5 text-red-600 dark:text-red-400" />
            </button>
            <button
              onClick={onClose}
              className="p-2 hover:bg-zinc-100 dark:hover:bg-zinc-800 rounded-lg transition-colors"
            >
              <X className="w-5 h-5 text-zinc-600 dark:text-zinc-400" />
            </button>
          </div>
        </div>

        {/* Quick Stats */}
        <div className="grid grid-cols-3 gap-4 p-4 border-b border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-800/50">
          <div className="text-center">
            <p className="text-2xl font-bold text-zinc-900 dark:text-zinc-100">
              {contacts.length}
            </p>
            <p className="text-xs text-zinc-500 dark:text-zinc-400">Contacts</p>
          </div>
          <div className="text-center">
            <p className="text-2xl font-bold text-zinc-900 dark:text-zinc-100">
              {deals.length}
            </p>
            <p className="text-xs text-zinc-500 dark:text-zinc-400">Deals</p>
          </div>
          <div className="text-center">
            <p className="text-2xl font-bold text-orange-600 dark:text-orange-400">
              {formatCurrency(totalDealValue)}
            </p>
            <p className="text-xs text-zinc-500 dark:text-zinc-400">Pipeline</p>
          </div>
        </div>

        {/* Tabs */}
        <div className="flex border-b border-zinc-200 dark:border-zinc-800">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex-1 px-4 py-3 text-sm font-medium transition-colors relative ${
                activeTab === tab.id
                  ? 'text-orange-600 dark:text-orange-400'
                  : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200'
              }`}
            >
              {tab.label}
              {tab.count !== undefined && tab.count > 0 && (
                <span className="ml-1.5 px-1.5 py-0.5 rounded-full text-xs bg-zinc-100 dark:bg-zinc-800">
                  {tab.count}
                </span>
              )}
              {activeTab === tab.id && (
                <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-orange-600 dark:bg-orange-400" />
              )}
            </button>
          ))}
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-6">
          {/* Overview Tab */}
          {activeTab === 'overview' && (
            <div className="space-y-6">
              {/* Contact Info */}
              <div className="space-y-4">
                <h3 className="text-sm font-medium text-zinc-500 dark:text-zinc-400 uppercase tracking-wider">
                  Company Information
                </h3>

                <div className="space-y-3">
                  {account.website && (
                    <div className="flex items-center gap-3">
                      <Globe className="w-5 h-5 text-zinc-400" />
                      <a
                        href={account.website.startsWith('http') ? account.website : `https://${account.website}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-sm text-zinc-900 dark:text-zinc-100 hover:text-orange-600 dark:hover:text-orange-400 flex items-center gap-1"
                      >
                        {account.website}
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    </div>
                  )}

                  {account.phone && (
                    <div className="flex items-center gap-3">
                      <Phone className="w-5 h-5 text-zinc-400" />
                      <a
                        href={`tel:${account.phone}`}
                        className="text-sm text-zinc-900 dark:text-zinc-100 hover:text-orange-600 dark:hover:text-orange-400"
                      >
                        {account.phone}
                      </a>
                    </div>
                  )}

                  {formatAddress() && (
                    <div className="flex items-start gap-3">
                      <MapPin className="w-5 h-5 text-zinc-400 mt-0.5" />
                      <span className="text-sm text-zinc-900 dark:text-zinc-100">
                        {formatAddress()}
                      </span>
                    </div>
                  )}
                </div>
              </div>

              {/* Business Info */}
              <div className="space-y-4">
                <h3 className="text-sm font-medium text-zinc-500 dark:text-zinc-400 uppercase tracking-wider">
                  Business Details
                </h3>

                <div className="grid grid-cols-2 gap-4">
                  {account.employeeCount && (
                    <div className="p-4 rounded-lg bg-zinc-50 dark:bg-zinc-800/50">
                      <div className="flex items-center gap-2 text-zinc-500 dark:text-zinc-400 mb-1">
                        <Users className="w-4 h-4" />
                        <span className="text-xs">Employees</span>
                      </div>
                      <p className="text-lg font-semibold text-zinc-900 dark:text-zinc-100">
                        {account.employeeCount.toLocaleString()}
                      </p>
                    </div>
                  )}

                  {account.annualRevenue && (
                    <div className="p-4 rounded-lg bg-zinc-50 dark:bg-zinc-800/50">
                      <div className="flex items-center gap-2 text-zinc-500 dark:text-zinc-400 mb-1">
                        <DollarSign className="w-4 h-4" />
                        <span className="text-xs">Annual Revenue</span>
                      </div>
                      <p className="text-lg font-semibold text-zinc-900 dark:text-zinc-100">
                        {formatCurrency(Number(account.annualRevenue))}
                      </p>
                    </div>
                  )}
                </div>
              </div>

              {/* Tags */}
              {account.tags && account.tags.length > 0 && (
                <div className="space-y-4">
                  <h3 className="text-sm font-medium text-zinc-500 dark:text-zinc-400 uppercase tracking-wider">
                    Tags
                  </h3>

                  <div className="flex flex-wrap gap-2">
                    {account.tags.map((tag: any) => (
                      <span
                        key={tag.id}
                        className="px-3 py-1 rounded-full text-sm font-medium"
                        style={{
                          backgroundColor: `${tag.color}20`,
                          color: tag.color,
                        }}
                      >
                        {tag.name}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {/* Additional Info */}
              <div className="space-y-4">
                <h3 className="text-sm font-medium text-zinc-500 dark:text-zinc-400 uppercase tracking-wider">
                  Additional Information
                </h3>

                <div className="space-y-3">
                  {account.owner && (
                    <div className="flex items-center justify-between">
                      <span className="text-sm text-zinc-500 dark:text-zinc-400">
                        Owner
                      </span>
                      <span className="text-sm text-zinc-900 dark:text-zinc-100">
                        {account.owner.name}
                      </span>
                    </div>
                  )}

                  <div className="flex items-center justify-between">
                    <span className="text-sm text-zinc-500 dark:text-zinc-400">
                      Created
                    </span>
                    <span className="text-sm text-zinc-900 dark:text-zinc-100">
                      {formatDate(account.createdAt)}
                    </span>
                  </div>

                  <div className="flex items-center justify-between">
                    <span className="text-sm text-zinc-500 dark:text-zinc-400">
                      Last Updated
                    </span>
                    <span className="text-sm text-zinc-900 dark:text-zinc-100">
                      {formatDate(account.updatedAt)}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Contacts Tab */}
          {activeTab === 'contacts' && (
            <div className="space-y-4">
              {contacts.length === 0 ? (
                <div className="text-center py-12">
                  <Users className="w-12 h-12 mx-auto text-zinc-300 dark:text-zinc-700 mb-4" />
                  <p className="text-sm text-zinc-500 dark:text-zinc-400">
                    No contacts yet
                  </p>
                </div>
              ) : (
                <div className="space-y-3">
                  {contacts.map((contact) => (
                    <button
                      key={contact.id}
                      onClick={() => onViewContact?.(contact.id)}
                      className="w-full flex items-center gap-3 p-3 rounded-lg hover:bg-zinc-50 dark:hover:bg-zinc-800/50 transition-colors text-left"
                    >
                      {contact.avatarUrl ? (
                        <img
                          src={contact.avatarUrl}
                          alt={contact.name}
                          className="w-10 h-10 rounded-full object-cover"
                        />
                      ) : (
                        <div className="w-10 h-10 rounded-full bg-gradient-to-br from-orange-400 to-orange-600 flex items-center justify-center text-white text-sm font-semibold">
                          {getInitials(contact.name)}
                        </div>
                      )}
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2">
                          <p className="text-sm font-medium text-zinc-900 dark:text-zinc-100 truncate">
                            {contact.name}
                          </p>
                          {contact.isPrimary && (
                            <span className="px-1.5 py-0.5 rounded text-xs font-medium bg-orange-100 text-orange-800 dark:bg-orange-950/30 dark:text-orange-400">
                              Primary
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-zinc-500 dark:text-zinc-400 truncate">
                          {contact.title || contact.email}
                        </p>
                      </div>
                      <div className="flex gap-2">
                        {contact.email && (
                          <a
                            href={`mailto:${contact.email}`}
                            onClick={(e) => e.stopPropagation()}
                            className="p-1.5 hover:bg-zinc-200 dark:hover:bg-zinc-700 rounded transition-colors"
                          >
                            <Mail className="w-4 h-4 text-zinc-400" />
                          </a>
                        )}
                        {contact.phone && (
                          <a
                            href={`tel:${contact.phone}`}
                            onClick={(e) => e.stopPropagation()}
                            className="p-1.5 hover:bg-zinc-200 dark:hover:bg-zinc-700 rounded transition-colors"
                          >
                            <Phone className="w-4 h-4 text-zinc-400" />
                          </a>
                        )}
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Deals Tab */}
          {activeTab === 'deals' && (
            <div className="space-y-4">
              {deals.length === 0 ? (
                <div className="text-center py-12">
                  <DollarSign className="w-12 h-12 mx-auto text-zinc-300 dark:text-zinc-700 mb-4" />
                  <p className="text-sm text-zinc-500 dark:text-zinc-400">
                    No deals yet
                  </p>
                </div>
              ) : (
                <div className="space-y-3">
                  {deals.map((deal) => (
                    <div
                      key={deal.id}
                      className="p-4 rounded-lg border border-zinc-200 dark:border-zinc-800 hover:border-orange-200 dark:hover:border-orange-800 transition-colors"
                    >
                      <div className="flex items-start justify-between mb-2">
                        <h4 className="text-sm font-medium text-zinc-900 dark:text-zinc-100">
                          {deal.name}
                        </h4>
                        {deal.stage && (
                          <span
                            className="px-2 py-0.5 rounded text-xs font-medium"
                            style={{
                              backgroundColor: deal.stage.color ? `${deal.stage.color}20` : '#f4f4f5',
                              color: deal.stage.color || '#71717a',
                            }}
                          >
                            {deal.stage.name}
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-4 text-sm">
                        <div className="flex items-center gap-1 text-zinc-600 dark:text-zinc-400">
                          <DollarSign className="w-4 h-4" />
                          <span>{formatCurrency(deal.value)}</span>
                        </div>
                        <div className="flex items-center gap-1 text-zinc-600 dark:text-zinc-400">
                          <TrendingUp className="w-4 h-4" />
                          <span>{deal.probability}%</span>
                        </div>
                        {deal.expectedCloseDate && (
                          <div className="flex items-center gap-1 text-zinc-600 dark:text-zinc-400">
                            <Calendar className="w-4 h-4" />
                            <span>{formatDate(deal.expectedCloseDate)}</span>
                          </div>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </>
  );
}
