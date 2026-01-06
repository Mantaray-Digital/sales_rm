'use client';

import { useState, useEffect } from 'react';
import {
  X,
  Phone,
  Mail,
  Calendar,
  FileText,
  ThumbsUp,
  Minus,
  ThumbsDown,
  Loader2,
  AlertCircle,
  Clock,
} from 'lucide-react';

interface Deal {
  id: string;
  name: string;
}

interface Contact {
  id: string;
  name: string;
}

interface Account {
  id: string;
  name: string;
}

interface LogActivityModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (data: {
    type: 'CALL' | 'EMAIL' | 'MEETING' | 'NOTE';
    subject: string;
    description?: string;
    outcome?: 'POSITIVE' | 'NEUTRAL' | 'NEGATIVE';
    duration?: number;
    occurredAt?: string;
    dealId?: string;
    contactId?: string;
    accountId?: string;
  }) => Promise<{ success: boolean; error?: string }>;
  preselectedDeal?: Deal;
  preselectedContact?: Contact;
  preselectedAccount?: Account;
  deals?: Deal[];
  contacts?: Contact[];
  accounts?: Account[];
}

const ACTIVITY_TYPES = [
  { type: 'CALL' as const, icon: Phone, label: 'Call', placeholder: 'Call with...' },
  { type: 'EMAIL' as const, icon: Mail, label: 'Email', placeholder: 'Email about...' },
  {
    type: 'MEETING' as const,
    icon: Calendar,
    label: 'Meeting',
    placeholder: 'Meeting to discuss...',
  },
  { type: 'NOTE' as const, icon: FileText, label: 'Note', placeholder: 'Note about...' },
];

export function LogActivityModal({
  isOpen,
  onClose,
  onSubmit,
  preselectedDeal,
  preselectedContact,
  preselectedAccount,
  deals = [],
  contacts = [],
  accounts = [],
}: LogActivityModalProps) {
  const [type, setType] = useState<'CALL' | 'EMAIL' | 'MEETING' | 'NOTE' | null>(null);
  const [subject, setSubject] = useState('');
  const [description, setDescription] = useState('');
  const [outcome, setOutcome] = useState<'POSITIVE' | 'NEUTRAL' | 'NEGATIVE' | null>(null);
  const [duration, setDuration] = useState<number | ''>('');
  const [occurredAt, setOccurredAt] = useState('');
  const [dealId, setDealId] = useState('');
  const [contactId, setContactId] = useState('');
  const [accountId, setAccountId] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen) {
      setType(null);
      setSubject('');
      setDescription('');
      setOutcome(null);
      setDuration('');
      setOccurredAt('');
      setDealId(preselectedDeal?.id || '');
      setContactId(preselectedContact?.id || '');
      setAccountId(preselectedAccount?.id || '');
      setError(null);
    }
  }, [isOpen, preselectedDeal, preselectedContact, preselectedAccount]);

  const handleSubmit = async () => {
    if (!type || !subject.trim()) {
      setError('Please select a type and enter a subject');
      return;
    }

    setIsSubmitting(true);
    setError(null);

    const result = await onSubmit({
      type,
      subject: subject.trim(),
      description: description.trim() || undefined,
      outcome: outcome || undefined,
      duration: duration ? Number(duration) : undefined,
      occurredAt: occurredAt || undefined,
      dealId: dealId || undefined,
      contactId: contactId || undefined,
      accountId: accountId || undefined,
    });

    setIsSubmitting(false);

    if (result.success) {
      onClose();
    } else {
      setError(result.error || 'Failed to log activity');
    }
  };

  const selectedType = ACTIVITY_TYPES.find((t) => t.type === type);
  const showDuration = type === 'CALL' || type === 'MEETING';
  const showContact = type === 'CALL' || type === 'EMAIL' || type === 'MEETING';

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm">
      <div className="bg-white dark:bg-zinc-900 rounded-xl shadow-2xl w-full max-w-lg mx-4 max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-zinc-200 dark:border-zinc-800">
          <h2 className="text-xl font-semibold text-zinc-900 dark:text-zinc-100">Log Activity</h2>
          <button
            onClick={onClose}
            className="p-2 hover:bg-zinc-100 dark:hover:bg-zinc-800 rounded-lg transition-colors"
          >
            <X className="w-5 h-5 text-zinc-600 dark:text-zinc-400" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 space-y-6">
          {error && (
            <div className="p-4 bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900 rounded-lg flex items-start gap-3">
              <AlertCircle className="w-5 h-5 text-red-600 dark:text-red-400 flex-shrink-0 mt-0.5" />
              <p className="text-sm text-red-700 dark:text-red-300">{error}</p>
            </div>
          )}

          {/* Activity Type */}
          <div>
            <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-3">
              Activity Type
            </label>
            <div className="grid grid-cols-4 gap-2">
              {ACTIVITY_TYPES.map(({ type: t, icon: Icon, label }) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setType(t)}
                  className={`flex flex-col items-center gap-2 p-3 rounded-lg border-2 transition-all ${
                    type === t
                      ? 'border-orange-500 bg-orange-50 dark:bg-orange-950/30 text-orange-700 dark:text-orange-300'
                      : 'border-zinc-200 dark:border-zinc-700 hover:border-zinc-300 dark:hover:border-zinc-600 text-zinc-600 dark:text-zinc-400'
                  }`}
                >
                  <Icon className="w-5 h-5" />
                  <span className="text-xs font-medium">{label}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Subject */}
          <div>
            <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-2">
              Subject
            </label>
            <input
              type="text"
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              placeholder={selectedType?.placeholder || 'Enter subject...'}
              className="w-full px-3 py-2 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-orange-500"
            />
          </div>

          {/* Description */}
          <div>
            <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-2">
              Description (optional)
            </label>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={3}
              placeholder="Add details..."
              className="w-full px-3 py-2 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-orange-500 resize-none"
            />
          </div>

          {/* Outcome */}
          <div>
            <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-2">
              Outcome (optional)
            </label>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setOutcome(outcome === 'POSITIVE' ? null : 'POSITIVE')}
                className={`flex items-center gap-2 px-3 py-2 rounded-lg border-2 transition-all ${
                  outcome === 'POSITIVE'
                    ? 'border-green-500 bg-green-50 dark:bg-green-950/30 text-green-700 dark:text-green-300'
                    : 'border-zinc-200 dark:border-zinc-700 hover:border-zinc-300 dark:hover:border-zinc-600 text-zinc-600 dark:text-zinc-400'
                }`}
              >
                <ThumbsUp className="w-4 h-4" />
                <span className="text-sm">Positive</span>
              </button>
              <button
                type="button"
                onClick={() => setOutcome(outcome === 'NEUTRAL' ? null : 'NEUTRAL')}
                className={`flex items-center gap-2 px-3 py-2 rounded-lg border-2 transition-all ${
                  outcome === 'NEUTRAL'
                    ? 'border-zinc-500 bg-zinc-100 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300'
                    : 'border-zinc-200 dark:border-zinc-700 hover:border-zinc-300 dark:hover:border-zinc-600 text-zinc-600 dark:text-zinc-400'
                }`}
              >
                <Minus className="w-4 h-4" />
                <span className="text-sm">Neutral</span>
              </button>
              <button
                type="button"
                onClick={() => setOutcome(outcome === 'NEGATIVE' ? null : 'NEGATIVE')}
                className={`flex items-center gap-2 px-3 py-2 rounded-lg border-2 transition-all ${
                  outcome === 'NEGATIVE'
                    ? 'border-red-500 bg-red-50 dark:bg-red-950/30 text-red-700 dark:text-red-300'
                    : 'border-zinc-200 dark:border-zinc-700 hover:border-zinc-300 dark:hover:border-zinc-600 text-zinc-600 dark:text-zinc-400'
                }`}
              >
                <ThumbsDown className="w-4 h-4" />
                <span className="text-sm">Negative</span>
              </button>
            </div>
          </div>

          {/* Duration (for Call/Meeting) */}
          {showDuration && (
            <div>
              <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-2">
                <Clock className="w-4 h-4 inline mr-1" />
                Duration (optional)
              </label>
              <div className="flex items-center gap-2">
                <input
                  type="number"
                  value={duration}
                  onChange={(e) => setDuration(e.target.value ? parseInt(e.target.value, 10) : '')}
                  min={0}
                  placeholder="0"
                  className="w-24 px-3 py-2 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-orange-500"
                />
                <span className="text-sm text-zinc-600 dark:text-zinc-400">minutes</span>
              </div>
            </div>
          )}

          {/* Contact (for Call/Email/Meeting) */}
          {showContact && !preselectedContact && contacts.length > 0 && (
            <div>
              <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-2">
                With Contact
              </label>
              <select
                value={contactId}
                onChange={(e) => setContactId(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-orange-500"
              >
                <option value="">Select a contact...</option>
                {contacts.map((contact) => (
                  <option key={contact.id} value={contact.id}>
                    {contact.name}
                  </option>
                ))}
              </select>
            </div>
          )}

          {/* Preselected Contact Display */}
          {showContact && preselectedContact && (
            <div>
              <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-2">
                With Contact
              </label>
              <div className="px-3 py-2 rounded-lg bg-zinc-100 dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100">
                {preselectedContact.name}
              </div>
            </div>
          )}

          {/* Occurred At */}
          <div>
            <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-2">
              When (optional, defaults to now)
            </label>
            <input
              type="datetime-local"
              value={occurredAt}
              onChange={(e) => setOccurredAt(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-orange-500"
            />
          </div>

          {/* Link to Deal */}
          {!preselectedDeal && deals.length > 0 && (
            <div>
              <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-2">
                Link to Deal (optional)
              </label>
              <select
                value={dealId}
                onChange={(e) => setDealId(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-orange-500"
              >
                <option value="">Select a deal...</option>
                {deals.map((deal) => (
                  <option key={deal.id} value={deal.id}>
                    {deal.name}
                  </option>
                ))}
              </select>
            </div>
          )}

          {/* Preselected Deal Display */}
          {preselectedDeal && (
            <div>
              <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-2">
                Linked Deal
              </label>
              <div className="px-3 py-2 rounded-lg bg-zinc-100 dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100">
                {preselectedDeal.name}
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end gap-3 p-6 border-t border-zinc-200 dark:border-zinc-800">
          <button
            type="button"
            onClick={onClose}
            disabled={isSubmitting}
            className="px-4 py-2 text-sm font-medium text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800 rounded-lg transition-colors disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            onClick={handleSubmit}
            disabled={isSubmitting || !type || !subject.trim()}
            className="px-4 py-2 text-sm font-medium text-white bg-orange-600 hover:bg-orange-700 rounded-lg transition-colors disabled:bg-zinc-400 disabled:cursor-not-allowed flex items-center gap-2"
          >
            {isSubmitting ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                Logging...
              </>
            ) : (
              'Log Activity'
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
