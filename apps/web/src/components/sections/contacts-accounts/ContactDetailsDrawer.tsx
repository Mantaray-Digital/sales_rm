'use client';

import { useState } from 'react';
import {
  X,
  Mail,
  Phone,
  Building2,
  MapPin,
  Calendar,
  Tag,
  Briefcase,
  Edit,
  Trash2,
  ExternalLink,
  Linkedin,
  Twitter,
  Clock,
  MessageSquare,
  PhoneCall,
  Video,
  FileText,
  DollarSign,
  TrendingUp,
} from 'lucide-react';

interface Contact {
  id: string;
  name: string;
  email: string;
  phone?: string;
  title?: string;
  status: string;
  avatarUrl?: string;
  linkedinUrl?: string;
  twitterUrl?: string;
  createdAt: string;
  updatedAt: string;
  account?: {
    id: string;
    name: string;
  };
  owner?: {
    name: string;
    avatarUrl?: string;
  };
  tags?: Array<{ tag: { id: string; name: string; color: string } }>;
  leadSource?: {
    name: string;
  };
}

interface Activity {
  id: string;
  type: string;
  subject: string;
  description?: string;
  createdAt: string;
  user?: { name: string };
}

interface Deal {
  id: string;
  name: string;
  value: number;
  stage?: { name: string; color?: string };
  probability: number;
  expectedCloseDate?: string;
}

interface ContactDetailsDrawerProps {
  isOpen: boolean;
  contact: Contact | null;
  activities?: Activity[];
  deals?: Deal[];
  onClose: () => void;
  onEdit: (contact: Contact) => void;
  onDelete: (id: string) => void;
}

type TabType = 'overview' | 'activities' | 'deals';

const STATUS_COLORS: Record<string, string> = {
  LEAD: 'bg-blue-100 text-blue-800 dark:bg-blue-950/30 dark:text-blue-400',
  PROSPECT: 'bg-amber-100 text-amber-800 dark:bg-amber-950/30 dark:text-amber-400',
  CLIENT: 'bg-green-100 text-green-800 dark:bg-green-950/30 dark:text-green-400',
  INACTIVE: 'bg-zinc-100 text-zinc-800 dark:bg-zinc-800 dark:text-zinc-400',
};

const ACTIVITY_ICONS: Record<string, any> = {
  CALL: PhoneCall,
  EMAIL: MessageSquare,
  MEETING: Video,
  NOTE: FileText,
  TASK: Clock,
};

export function ContactDetailsDrawer({
  isOpen,
  contact,
  activities = [],
  deals = [],
  onClose,
  onEdit,
  onDelete,
}: ContactDetailsDrawerProps) {
  const [activeTab, setActiveTab] = useState<TabType>('overview');

  if (!isOpen || !contact) return null;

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
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(value);
  };

  const tabs: Array<{ id: TabType; label: string; count?: number }> = [
    { id: 'overview', label: 'Overview' },
    { id: 'activities', label: 'Activities', count: activities.length },
    { id: 'deals', label: 'Deals', count: deals.length },
  ];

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
            {contact.avatarUrl ? (
              <img
                src={contact.avatarUrl}
                alt={contact.name}
                className="w-16 h-16 rounded-full object-cover"
              />
            ) : (
              <div className="w-16 h-16 rounded-full bg-gradient-to-br from-orange-400 to-orange-600 flex items-center justify-center text-white text-xl font-semibold">
                {getInitials(contact.name)}
              </div>
            )}

            <div className="flex-1 min-w-0">
              <h2 className="text-xl font-semibold text-zinc-900 dark:text-zinc-100 truncate">
                {contact.name}
              </h2>
              {contact.title && (
                <p className="text-sm text-zinc-600 dark:text-zinc-400">
                  {contact.title}
                </p>
              )}
              <div className="mt-2">
                <span
                  className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                    STATUS_COLORS[contact.status] || STATUS_COLORS.LEAD
                  }`}
                >
                  {contact.status}
                </span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => onEdit(contact)}
              className="p-2 hover:bg-zinc-100 dark:hover:bg-zinc-800 rounded-lg transition-colors"
              title="Edit contact"
            >
              <Edit className="w-5 h-5 text-zinc-600 dark:text-zinc-400" />
            </button>
            <button
              onClick={() => onDelete(contact.id)}
              className="p-2 hover:bg-red-100 dark:hover:bg-red-950/30 rounded-lg transition-colors"
              title="Delete contact"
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
                  Contact Information
                </h3>

                <div className="space-y-3">
                  <div className="flex items-center gap-3">
                    <Mail className="w-5 h-5 text-zinc-400" />
                    <a
                      href={`mailto:${contact.email}`}
                      className="text-sm text-zinc-900 dark:text-zinc-100 hover:text-orange-600 dark:hover:text-orange-400"
                    >
                      {contact.email}
                    </a>
                  </div>

                  {contact.phone && (
                    <div className="flex items-center gap-3">
                      <Phone className="w-5 h-5 text-zinc-400" />
                      <a
                        href={`tel:${contact.phone}`}
                        className="text-sm text-zinc-900 dark:text-zinc-100 hover:text-orange-600 dark:hover:text-orange-400"
                      >
                        {contact.phone}
                      </a>
                    </div>
                  )}

                  {contact.account && (
                    <div className="flex items-center gap-3">
                      <Building2 className="w-5 h-5 text-zinc-400" />
                      <span className="text-sm text-zinc-900 dark:text-zinc-100">
                        {contact.account.name}
                      </span>
                    </div>
                  )}
                </div>
              </div>

              {/* Social Links */}
              {(contact.linkedinUrl || contact.twitterUrl) && (
                <div className="space-y-4">
                  <h3 className="text-sm font-medium text-zinc-500 dark:text-zinc-400 uppercase tracking-wider">
                    Social Profiles
                  </h3>

                  <div className="flex gap-3">
                    {contact.linkedinUrl && (
                      <a
                        href={contact.linkedinUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex items-center gap-2 px-3 py-2 rounded-lg bg-blue-50 dark:bg-blue-950/30 text-blue-600 dark:text-blue-400 hover:bg-blue-100 dark:hover:bg-blue-950/50 transition-colors"
                      >
                        <Linkedin className="w-4 h-4" />
                        <span className="text-sm font-medium">LinkedIn</span>
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    )}

                    {contact.twitterUrl && (
                      <a
                        href={contact.twitterUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex items-center gap-2 px-3 py-2 rounded-lg bg-sky-50 dark:bg-sky-950/30 text-sky-600 dark:text-sky-400 hover:bg-sky-100 dark:hover:bg-sky-950/50 transition-colors"
                      >
                        <Twitter className="w-4 h-4" />
                        <span className="text-sm font-medium">Twitter</span>
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    )}
                  </div>
                </div>
              )}

              {/* Tags */}
              {contact.tags && contact.tags.length > 0 && (
                <div className="space-y-4">
                  <h3 className="text-sm font-medium text-zinc-500 dark:text-zinc-400 uppercase tracking-wider">
                    Tags
                  </h3>

                  <div className="flex flex-wrap gap-2">
                    {contact.tags.map(({ tag }) => (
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
                  {contact.leadSource && (
                    <div className="flex items-center justify-between">
                      <span className="text-sm text-zinc-500 dark:text-zinc-400">
                        Lead Source
                      </span>
                      <span className="text-sm text-zinc-900 dark:text-zinc-100">
                        {contact.leadSource.name}
                      </span>
                    </div>
                  )}

                  {contact.owner && (
                    <div className="flex items-center justify-between">
                      <span className="text-sm text-zinc-500 dark:text-zinc-400">
                        Owner
                      </span>
                      <span className="text-sm text-zinc-900 dark:text-zinc-100">
                        {contact.owner.name}
                      </span>
                    </div>
                  )}

                  <div className="flex items-center justify-between">
                    <span className="text-sm text-zinc-500 dark:text-zinc-400">
                      Created
                    </span>
                    <span className="text-sm text-zinc-900 dark:text-zinc-100">
                      {formatDate(contact.createdAt)}
                    </span>
                  </div>

                  <div className="flex items-center justify-between">
                    <span className="text-sm text-zinc-500 dark:text-zinc-400">
                      Last Updated
                    </span>
                    <span className="text-sm text-zinc-900 dark:text-zinc-100">
                      {formatDate(contact.updatedAt)}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Activities Tab */}
          {activeTab === 'activities' && (
            <div className="space-y-4">
              {activities.length === 0 ? (
                <div className="text-center py-12">
                  <Clock className="w-12 h-12 mx-auto text-zinc-300 dark:text-zinc-700 mb-4" />
                  <p className="text-sm text-zinc-500 dark:text-zinc-400">
                    No activities yet
                  </p>
                </div>
              ) : (
                <div className="space-y-3">
                  {activities.map((activity) => {
                    const Icon = ACTIVITY_ICONS[activity.type] || FileText;
                    return (
                      <div
                        key={activity.id}
                        className="flex gap-3 p-3 rounded-lg hover:bg-zinc-50 dark:hover:bg-zinc-800/50 transition-colors"
                      >
                        <div className="w-8 h-8 rounded-full bg-zinc-100 dark:bg-zinc-800 flex items-center justify-center flex-shrink-0">
                          <Icon className="w-4 h-4 text-zinc-500 dark:text-zinc-400" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium text-zinc-900 dark:text-zinc-100">
                            {activity.subject}
                          </p>
                          {activity.description && (
                            <p className="text-sm text-zinc-500 dark:text-zinc-400 truncate">
                              {activity.description}
                            </p>
                          )}
                          <p className="text-xs text-zinc-400 dark:text-zinc-500 mt-1">
                            {activity.user?.name} • {formatDate(activity.createdAt)}
                          </p>
                        </div>
                      </div>
                    );
                  })}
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
