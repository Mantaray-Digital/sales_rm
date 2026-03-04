'use client';

import { useState } from 'react';
import { X, Minus, Plus, Users, Loader2, Check } from 'lucide-react';
import { PLAN_DISPLAY_NAMES, PLAN_DESCRIPTIONS } from '@/hooks/convex/useBilling';

interface UpgradeModalProps {
  plan: 'PRO' | 'PREMIUM';
  currentSeats: number;
  pricePerSeat: number;
  isLoading: boolean;
  onClose: () => void;
  onConfirm: (seats: number) => void;
}

const PLAN_HIGHLIGHTS: Record<string, string[]> = {
  PRO: [
    'Up to 10,000 contacts',
    'Unlimited deals',
    'Multiple pipelines',
    'Email integration',
    'Advanced analytics',
    'Custom fields',
  ],
  PREMIUM: [
    'Unlimited contacts',
    'Unlimited deals',
    'Unlimited pipelines',
    'API access',
    'Priority support',
    'Custom integrations',
  ],
};

export function UpgradeModal({
  plan,
  currentSeats,
  pricePerSeat,
  isLoading,
  onClose,
  onConfirm,
}: UpgradeModalProps) {
  const [seats, setSeats] = useState(Math.max(1, currentSeats));

  const handleSeatsChange = (delta: number) => {
    setSeats((prev) => Math.max(1, Math.min(100, prev + delta)));
  };

  const handleInputChange = (value: string) => {
    const parsed = parseInt(value, 10);
    if (!isNaN(parsed)) {
      setSeats(Math.max(1, Math.min(100, parsed)));
    }
  };

  const monthlyTotal = seats * pricePerSeat;
  const highlights = PLAN_HIGHLIGHTS[plan] || [];

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white dark:bg-zinc-900 rounded-xl w-full max-w-lg">
        <div className="px-5 py-4 border-b border-zinc-100 dark:border-zinc-800 flex items-center justify-between">
          <h3 className="font-semibold text-zinc-900 dark:text-zinc-100">
            Upgrade to {PLAN_DISPLAY_NAMES[plan]}
          </h3>
          <button
            onClick={onClose}
            disabled={isLoading}
            className="text-zinc-400 hover:text-zinc-600 disabled:opacity-50"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 space-y-6">
          <div>
            <p className="text-sm text-zinc-600 dark:text-zinc-400 mb-4">
              {PLAN_DESCRIPTIONS[plan]}
            </p>
            <div className="grid grid-cols-2 gap-2">
              {highlights.map((highlight) => (
                <div key={highlight} className="flex items-center gap-2 text-sm">
                  <Check className="w-4 h-4 text-green-500 flex-shrink-0" />
                  <span className="text-zinc-700 dark:text-zinc-300">{highlight}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="border-t border-zinc-100 dark:border-zinc-800 pt-6">
            <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-3">
              Number of Seats
            </label>
            <div className="flex items-center gap-4">
              <div className="flex items-center border border-zinc-200 dark:border-zinc-700 rounded-lg">
                <button
                  onClick={() => handleSeatsChange(-1)}
                  disabled={seats <= 1 || isLoading}
                  className="p-3 text-zinc-500 hover:text-zinc-700 dark:hover:text-zinc-300 hover:bg-zinc-50 dark:hover:bg-zinc-800 disabled:opacity-50 disabled:cursor-not-allowed rounded-l-lg"
                >
                  <Minus className="w-4 h-4" />
                </button>
                <div className="flex items-center gap-2 px-4 border-x border-zinc-200 dark:border-zinc-700">
                  <Users className="w-4 h-4 text-zinc-400" />
                  <input
                    type="number"
                    value={seats}
                    onChange={(e) => handleInputChange(e.target.value)}
                    disabled={isLoading}
                    min={1}
                    max={100}
                    className="w-12 text-center bg-transparent text-zinc-900 dark:text-zinc-100 font-medium focus:outline-none"
                  />
                </div>
                <button
                  onClick={() => handleSeatsChange(1)}
                  disabled={seats >= 100 || isLoading}
                  className="p-3 text-zinc-500 hover:text-zinc-700 dark:hover:text-zinc-300 hover:bg-zinc-50 dark:hover:bg-zinc-800 disabled:opacity-50 disabled:cursor-not-allowed rounded-r-lg"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>
              <div className="text-sm text-zinc-600 dark:text-zinc-400">
                ${pricePerSeat}/seat/month
              </div>
            </div>
            <p className="mt-2 text-xs text-zinc-500">
              Each seat allows one team member to access the CRM
            </p>
          </div>

          <div className="bg-zinc-50 dark:bg-zinc-800/50 rounded-lg p-4">
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm text-zinc-600 dark:text-zinc-400">
                {seats} seat{seats !== 1 ? 's' : ''} x ${pricePerSeat}/month
              </span>
              <span className="text-sm text-zinc-600 dark:text-zinc-400">
                ${monthlyTotal.toFixed(2)}
              </span>
            </div>
            <div className="flex items-center justify-between pt-2 border-t border-zinc-200 dark:border-zinc-700">
              <span className="font-medium text-zinc-900 dark:text-zinc-100">
                Monthly Total
              </span>
              <span className="text-xl font-bold text-zinc-900 dark:text-zinc-100">
                ${monthlyTotal.toFixed(2)}
              </span>
            </div>
          </div>

          <p className="text-xs text-zinc-500 text-center">
            You will be redirected to our payment provider to complete the checkout.
            Cancel anytime from your billing settings.
          </p>
        </div>

        <div className="px-5 py-4 border-t border-zinc-100 dark:border-zinc-800 flex justify-end gap-3">
          <button
            onClick={onClose}
            disabled={isLoading}
            className="px-4 py-2 text-sm text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800 rounded-lg disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            onClick={() => onConfirm(seats)}
            disabled={isLoading}
            className="px-6 py-2 bg-orange-500 hover:bg-orange-600 text-white rounded-lg text-sm font-medium disabled:opacity-50 flex items-center gap-2"
          >
            {isLoading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                Processing...
              </>
            ) : (
              <>
                Continue to Checkout
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
