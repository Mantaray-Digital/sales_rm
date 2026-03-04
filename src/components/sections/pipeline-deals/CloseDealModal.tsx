'use client';

import { useState, useEffect } from 'react';
import {
  X,
  Trophy,
  XCircle,
  Loader2,
  AlertCircle,
  Calendar,
  DollarSign,
  Check,
  Plus,
} from 'lucide-react';

interface Deal {
  id: string;
  title: string;
  value: number;
  contactName: string;
  accountName: string;
}

interface Reason {
  id: string;
  name: string;
  category?: string;
}

interface CloseDealModalProps {
  isOpen: boolean;
  onClose: () => void;
  deal: Deal | null;
  wonReasons: Reason[];
  lostReasons: Reason[];
  onCloseDeal: (data: {
    status: 'WON' | 'LOST';
    value?: number;
    reasonId?: string;
    notes?: string;
    closeDate?: string;
  }) => Promise<{ success: boolean; error?: string }>;
  onCreateWonReason?: (data: { name: string }) => Promise<{ success: boolean; error?: string; data?: Reason }>;
  onCreateLostReason?: (data: { name: string }) => Promise<{ success: boolean; error?: string; data?: Reason }>;
}

export function CloseDealModal({
  isOpen,
  onClose,
  deal,
  wonReasons,
  lostReasons,
  onCloseDeal,
  onCreateWonReason,
  onCreateLostReason,
}: CloseDealModalProps) {
  const [status, setStatus] = useState<'WON' | 'LOST' | null>(null);
  const [value, setValue] = useState<number>(0);
  const [reasonId, setReasonId] = useState('');

  // Inline reason creation state
  const [showCreateReason, setShowCreateReason] = useState(false);
  const [newReasonName, setNewReasonName] = useState('');
  const [isCreatingReason, setIsCreatingReason] = useState(false);
  const [localWonReasons, setLocalWonReasons] = useState<Reason[]>([]);
  const [localLostReasons, setLocalLostReasons] = useState<Reason[]>([]);
  const [notes, setNotes] = useState('');
  const [closeDate, setCloseDate] = useState(
    new Date().toISOString().split('T')[0]
  );
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Reset form when modal opens (not when reasons update)
  useEffect(() => {
    if (isOpen && deal) {
      setStatus(null);
      setValue(deal.value);
      setReasonId('');
      setNotes('');
      setCloseDate(new Date().toISOString().split('T')[0]);
      setError(null);
      setShowCreateReason(false);
      setNewReasonName('');
      setLocalWonReasons(wonReasons);
      setLocalLostReasons(lostReasons);
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, deal?.id]); // Only reset on modal open or deal change, not on reason list updates

  // Sync reasons from props without resetting form
  useEffect(() => {
    if (isOpen) {
      setLocalWonReasons(wonReasons);
      setLocalLostReasons(lostReasons);
    }
  }, [isOpen, wonReasons, lostReasons]);

  const reasons = status === 'WON' ? localWonReasons : status === 'LOST' ? localLostReasons : [];

  const handleCreateReason = async () => {
    if (!newReasonName.trim()) return;

    setIsCreatingReason(true);
    try {
      const createFn = status === 'WON' ? onCreateWonReason : onCreateLostReason;
      if (!createFn) return;

      const result = await createFn({ name: newReasonName.trim() });
      if (result.success && result.data) {
        // Add to local state and select it
        if (status === 'WON') {
          setLocalWonReasons((prev) => [...prev, result.data!]);
        } else {
          setLocalLostReasons((prev) => [...prev, result.data!]);
        }
        setReasonId(result.data.id);
        setShowCreateReason(false);
        setNewReasonName('');
      } else {
        setError(result.error || 'Failed to create reason');
      }
    } finally {
      setIsCreatingReason(false);
    }
  };

  const handleSubmit = async () => {
    if (!status) {
      setError('Please select Won or Lost');
      return;
    }

    setIsSubmitting(true);
    setError(null);

    try {
      const result = await onCloseDeal({
        status,
        value: value !== deal?.value ? value : undefined, // Only send if changed
        reasonId: reasonId || undefined,
        notes: notes || undefined,
        closeDate,
      });

      if (result.success) {
        onClose();
      } else {
        setError(result.error || 'Failed to close deal');
      }
    } catch (err: any) {
      setError(err.message || 'An error occurred');
    } finally {
      setIsSubmitting(false);
    }
  };

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(value);
  };

  if (!isOpen || !deal) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm">
      <div className="bg-white dark:bg-zinc-900 rounded-xl shadow-2xl w-full max-w-lg mx-4">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-zinc-200 dark:border-zinc-800">
          <div>
            <h2 className="text-xl font-semibold text-zinc-900 dark:text-zinc-100">
              Close Deal
            </h2>
            <p className="text-sm text-zinc-600 dark:text-zinc-400 mt-1">
              Mark this deal as won or lost
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-2 hover:bg-zinc-100 dark:hover:bg-zinc-800 rounded-lg transition-colors"
          >
            <X className="w-5 h-5 text-zinc-600 dark:text-zinc-400" />
          </button>
        </div>

        {/* Deal Info */}
        <div className="p-6 border-b border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-800/50">
          <h3 className="font-medium text-zinc-900 dark:text-zinc-100 mb-2">
            {deal.title}
          </h3>
          <div className="flex flex-wrap gap-4 text-sm text-zinc-600 dark:text-zinc-400">
            <div className="flex items-center gap-1">
              <DollarSign className="w-4 h-4" />
              {formatCurrency(deal.value)}
            </div>
            <div>{deal.contactName}</div>
            <div>{deal.accountName}</div>
          </div>
        </div>

        {/* Content */}
        <div className="p-6 space-y-6">
          {/* Error message */}
          {error && (
            <div className="p-4 bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900 rounded-lg flex items-start gap-3">
              <AlertCircle className="w-5 h-5 text-red-600 dark:text-red-400 flex-shrink-0 mt-0.5" />
              <p className="text-sm text-red-700 dark:text-red-300">{error}</p>
            </div>
          )}

          {/* Won/Lost Selection */}
          <div>
            <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-3">
              Outcome
            </label>
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => {
                  setStatus('WON');
                  setReasonId('');
                }}
                className={`flex items-center justify-center gap-2 p-4 rounded-lg border-2 transition-all ${
                  status === 'WON'
                    ? 'border-green-500 bg-green-50 dark:bg-green-950/30 text-green-700 dark:text-green-300'
                    : 'border-zinc-200 dark:border-zinc-700 hover:border-green-300 dark:hover:border-green-700 text-zinc-700 dark:text-zinc-300'
                }`}
              >
                <Trophy className={`w-5 h-5 ${status === 'WON' ? 'text-green-600' : ''}`} />
                <span className="font-medium">Won</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setStatus('LOST');
                  setReasonId('');
                }}
                className={`flex items-center justify-center gap-2 p-4 rounded-lg border-2 transition-all ${
                  status === 'LOST'
                    ? 'border-red-500 bg-red-50 dark:bg-red-950/30 text-red-700 dark:text-red-300'
                    : 'border-zinc-200 dark:border-zinc-700 hover:border-red-300 dark:hover:border-red-700 text-zinc-700 dark:text-zinc-300'
                }`}
              >
                <XCircle className={`w-5 h-5 ${status === 'LOST' ? 'text-red-600' : ''}`} />
                <span className="font-medium">Lost</span>
              </button>
            </div>
          </div>

          {/* Final Deal Value */}
          {status && (
            <div>
              <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-2">
                <DollarSign className="w-4 h-4 inline mr-1" />
                Final Deal Value
              </label>
              <div className="relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-500 dark:text-zinc-400">
                  $
                </span>
                <input
                  type="number"
                  value={value}
                  onChange={(e) => setValue(Number(e.target.value))}
                  min={0}
                  className="w-full pl-7 pr-3 py-2 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-orange-500"
                />
              </div>
              {value !== deal?.value && (
                <p className="mt-2 text-sm text-blue-600 dark:text-blue-400 flex items-center gap-1">
                  <Check className="w-3.5 h-3.5" />
                  Updated from {formatCurrency(deal?.value || 0)}
                </p>
              )}
            </div>
          )}

          {/* Reason Selection */}
          {status && (
            <div>
              <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-2">
                {status === 'WON' ? 'Why did we win?' : 'Why did we lose?'}
              </label>

              {showCreateReason ? (
                /* Inline Create Reason Form */
                <div className="space-y-2">
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={newReasonName}
                      onChange={(e) => setNewReasonName(e.target.value)}
                      placeholder={`Enter ${status === 'WON' ? 'won' : 'lost'} reason...`}
                      className="flex-1 px-3 py-2 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-orange-500"
                      autoFocus
                    />
                    <button
                      type="button"
                      onClick={handleCreateReason}
                      disabled={isCreatingReason || !newReasonName.trim()}
                      className="px-3 py-2 bg-orange-500 hover:bg-orange-600 disabled:bg-zinc-400 text-white rounded-lg text-sm font-medium transition-colors flex items-center gap-1"
                    >
                      {isCreatingReason ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        <Check className="w-4 h-4" />
                      )}
                    </button>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setShowCreateReason(false);
                      setNewReasonName('');
                    }}
                    className="text-sm text-zinc-500 hover:text-zinc-700 dark:hover:text-zinc-300"
                  >
                    Cancel
                  </button>
                </div>
              ) : (
                /* Reason Select Dropdown */
                <div className="space-y-2">
                  <select
                    value={reasonId}
                    onChange={(e) => setReasonId(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-orange-500"
                  >
                    <option value="">Select a reason (optional)</option>
                    {reasons.map((reason) => (
                      <option key={reason.id} value={reason.id}>
                        {reason.name}
                        {reason.category ? ` (${reason.category})` : ''}
                      </option>
                    ))}
                  </select>
                  {(status === 'WON' ? onCreateWonReason : onCreateLostReason) && (
                    <button
                      type="button"
                      onClick={() => setShowCreateReason(true)}
                      className="flex items-center gap-1 text-sm text-orange-600 dark:text-orange-400 hover:text-orange-700 dark:hover:text-orange-300"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      Add new reason
                    </button>
                  )}
                </div>
              )}
            </div>
          )}

          {/* Close Date */}
          {status && (
            <div>
              <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-2">
                <Calendar className="w-4 h-4 inline mr-1" />
                Close Date
              </label>
              <input
                type="date"
                value={closeDate}
                onChange={(e) => setCloseDate(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-orange-500"
              />
            </div>
          )}

          {/* Notes */}
          {status && (
            <div>
              <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-2">
                Notes (optional)
              </label>
              <textarea
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                rows={3}
                placeholder={
                  status === 'WON'
                    ? 'What helped close this deal?'
                    : 'What could we have done differently?'
                }
                className="w-full px-3 py-2 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-orange-500 resize-none"
              />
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
            disabled={isSubmitting || !status}
            className={`px-4 py-2 text-sm font-medium text-white rounded-lg transition-colors flex items-center gap-2 disabled:cursor-not-allowed ${
              status === 'WON'
                ? 'bg-green-600 hover:bg-green-700 disabled:bg-zinc-400'
                : status === 'LOST'
                ? 'bg-red-600 hover:bg-red-700 disabled:bg-zinc-400'
                : 'bg-zinc-400 cursor-not-allowed'
            }`}
          >
            {isSubmitting ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                Closing...
              </>
            ) : status === 'WON' ? (
              <>
                <Trophy className="w-4 h-4" />
                Mark as Won
              </>
            ) : status === 'LOST' ? (
              <>
                <XCircle className="w-4 h-4" />
                Mark as Lost
              </>
            ) : (
              'Select Outcome'
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
