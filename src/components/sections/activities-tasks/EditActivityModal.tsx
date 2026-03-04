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

interface Activity {
  id: string;
  type: 'CALL' | 'EMAIL' | 'MEETING' | 'NOTE';
  subject: string;
  description?: string;
  outcome?: 'POSITIVE' | 'NEUTRAL' | 'NEGATIVE';
  duration?: number;
  occurredAt: string;
}

interface EditActivityModalProps {
  isOpen: boolean;
  activity: Activity | null;
  onClose: () => void;
  onSubmit: (
    id: string,
    data: {
      subject?: string;
      description?: string;
      outcome?: 'POSITIVE' | 'NEUTRAL' | 'NEGATIVE';
      duration?: number;
      occurredAt?: string;
    }
  ) => Promise<{ success: boolean; error?: string }>;
}

const ACTIVITY_TYPES = [
  { type: 'CALL' as const, icon: Phone, label: 'Call' },
  { type: 'EMAIL' as const, icon: Mail, label: 'Email' },
  { type: 'MEETING' as const, icon: Calendar, label: 'Meeting' },
  { type: 'NOTE' as const, icon: FileText, label: 'Note' },
];

export function EditActivityModal({
  isOpen,
  activity,
  onClose,
  onSubmit,
}: EditActivityModalProps) {
  const [subject, setSubject] = useState('');
  const [description, setDescription] = useState('');
  const [outcome, setOutcome] = useState<'POSITIVE' | 'NEUTRAL' | 'NEGATIVE' | null>(null);
  const [duration, setDuration] = useState<number | ''>('');
  const [occurredAt, setOccurredAt] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen && activity) {
      setSubject(activity.subject);
      setDescription(activity.description || '');
      setOutcome(activity.outcome || null);
      setDuration(activity.duration || '');
      // Format date for datetime-local input
      if (activity.occurredAt) {
        const date = new Date(activity.occurredAt);
        const formatted = date.toISOString().slice(0, 16);
        setOccurredAt(formatted);
      }
      setError(null);
    }
  }, [isOpen, activity]);

  const handleSubmit = async () => {
    if (!activity || !subject.trim()) {
      setError('Subject is required');
      return;
    }

    setIsSubmitting(true);
    setError(null);

    const result = await onSubmit(activity.id, {
      subject: subject.trim(),
      description: description.trim() || undefined,
      outcome: outcome || undefined,
      duration: duration ? Number(duration) : undefined,
      occurredAt: occurredAt || undefined,
    });

    setIsSubmitting(false);

    if (result.success) {
      onClose();
    } else {
      setError(result.error || 'Failed to update activity');
    }
  };

  const activityType = activity ? ACTIVITY_TYPES.find((t) => t.type === activity.type) : null;
  const showDuration = activity?.type === 'CALL' || activity?.type === 'MEETING';

  if (!isOpen || !activity) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm">
      <div className="bg-white dark:bg-zinc-900 rounded-xl shadow-2xl w-full max-w-lg mx-4 max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-zinc-200 dark:border-zinc-800">
          <div className="flex items-center gap-3">
            {activityType && (
              <div className="w-10 h-10 rounded-full bg-orange-100 dark:bg-orange-950/30 flex items-center justify-center">
                <activityType.icon className="w-5 h-5 text-orange-600 dark:text-orange-400" />
              </div>
            )}
            <h2 className="text-xl font-semibold text-zinc-900 dark:text-zinc-100">
              Edit {activityType?.label}
            </h2>
          </div>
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

          {/* Subject */}
          <div>
            <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-2">
              Subject
            </label>
            <input
              type="text"
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              placeholder="Enter subject..."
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

          {/* Occurred At */}
          <div>
            <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-2">
              When
            </label>
            <input
              type="datetime-local"
              value={occurredAt}
              onChange={(e) => setOccurredAt(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-orange-500"
            />
          </div>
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
            disabled={isSubmitting || !subject.trim()}
            className="px-4 py-2 text-sm font-medium text-white bg-orange-600 hover:bg-orange-700 rounded-lg transition-colors disabled:bg-zinc-400 disabled:cursor-not-allowed flex items-center gap-2"
          >
            {isSubmitting ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                Saving...
              </>
            ) : (
              'Save Changes'
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
