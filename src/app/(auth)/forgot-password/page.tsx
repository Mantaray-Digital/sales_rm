'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Mail, ArrowRight, ArrowLeft, Check } from 'lucide-react';
import { AuthLayout } from '@/components/auth';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { useForgotPassword } from '@/hooks/convex/useAuth';

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [isSuccess, setIsSuccess] = useState(false);
  const { forgotPassword, isLoading, error } = useForgotPassword();

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();

    try {
      await forgotPassword(email);
      setIsSuccess(true);
    } catch {
      // Error is handled by the hook
    }
  }

  if (isSuccess) {
    return (
      <AuthLayout variant="forgot">
        <div className="text-center py-4">
          <div className="w-16 h-16 bg-green-100 dark:bg-green-900/30 rounded-full flex items-center justify-center mx-auto mb-4">
            <Check className="w-8 h-8 text-green-500" />
          </div>
          <h2 className="text-2xl font-bold text-zinc-900 dark:text-zinc-100 mb-2">
            Check your email
          </h2>
          <p className="text-zinc-600 dark:text-zinc-400 mb-6">
            We&apos;ve sent a password reset link to{' '}
            <span className="font-medium text-zinc-900 dark:text-zinc-100">
              {email}
            </span>
          </p>
          <p className="text-sm text-zinc-500 dark:text-zinc-400 mb-6">
            Didn&apos;t receive the email? Check your spam folder or{' '}
            <button
              onClick={() => {
                setIsSuccess(false);
                setEmail('');
              }}
              className="text-orange-500 hover:text-orange-600 font-medium"
            >
              try again
            </button>
          </p>
          <Link href="/signin">
            <Button variant="outline" leftIcon={<ArrowLeft className="w-4 h-4" />}>
              Back to sign in
            </Button>
          </Link>
        </div>
      </AuthLayout>
    );
  }

  return (
    <AuthLayout variant="forgot">
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-zinc-900 dark:text-zinc-100 mb-2">
          Forgot your password?
        </h1>
        <p className="text-zinc-600 dark:text-zinc-400">
          No worries! Enter your email and we&apos;ll send you a reset link.
        </p>
      </div>

      {error && (
        <div
          role="alert"
          aria-live="assertive"
          className="mb-6 p-4 bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900 rounded-xl"
        >
          <p className="text-sm text-red-600 dark:text-red-400">{error}</p>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-5">
        <Input
          id="email"
          type="email"
          label="Email address"
          placeholder="you@example.com"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
          disabled={isLoading}
          leftIcon={<Mail className="w-4 h-4" />}
        />

        <Button
          type="submit"
          fullWidth
          size="lg"
          isLoading={isLoading}
          rightIcon={!isLoading ? <ArrowRight className="w-4 h-4" /> : undefined}
        >
          {isLoading ? 'Sending...' : 'Send reset link'}
        </Button>
      </form>

      <div className="mt-8 pt-6 border-t border-zinc-200 dark:border-zinc-800">
        <Link
          href="/signin"
          className="flex items-center justify-center gap-2 text-sm text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to sign in
        </Link>
      </div>
    </AuthLayout>
  );
}
