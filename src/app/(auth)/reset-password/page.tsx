'use client';

import { useState, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { ArrowRight, ArrowLeft, Check, AlertCircle } from 'lucide-react';
import { AuthLayout } from '@/components/auth';
import { Button } from '@/components/ui/Button';
import { PasswordInput } from '@/components/ui/PasswordInput';
import { PasswordRequirements, validatePassword } from '@/components/ui/PasswordRequirements';
import { useResetPassword, useValidateResetToken } from '@/hooks/convex/useAuth';

function ResetPasswordForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const token = searchParams.get('token');

  const tokenValidation = useValidateResetToken(token);
  const { resetPassword, isLoading, error: resetError } = useResetPassword();

  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [isSuccess, setIsSuccess] = useState(false);

  const passwordValidation = validatePassword(password);
  const passwordsMatch = password === confirmPassword;
  const canSubmit = passwordValidation.valid && passwordsMatch && confirmPassword.length > 0;

  const displayError = error || resetError;

  // Derive token status from the Convex query
  const tokenStatus: 'loading' | 'valid' | 'invalid' = !token
    ? 'invalid'
    : tokenValidation === undefined
      ? 'loading'
      : tokenValidation?.valid
        ? 'valid'
        : 'invalid';

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();

    if (!passwordsMatch) {
      setError('Passwords do not match.');
      return;
    }

    if (!passwordValidation.valid) {
      setError('Please meet all password requirements.');
      return;
    }

    if (!token) return;

    setError(null);

    try {
      await resetPassword({ token, password, confirmPassword });
      setIsSuccess(true);
      setTimeout(() => {
        router.push('/signin');
      }, 3000);
    } catch {
      // Error is handled by the hook
    }
  }

  if (tokenStatus === 'loading') {
    return (
      <AuthLayout variant="reset">
        <div className="flex items-center justify-center py-12">
          <div className="text-center">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-orange-500 mx-auto mb-4" />
            <p className="text-sm text-zinc-600 dark:text-zinc-400">
              Validating reset link...
            </p>
          </div>
        </div>
      </AuthLayout>
    );
  }

  if (tokenStatus === 'invalid') {
    return (
      <AuthLayout variant="reset">
        <div className="text-center py-4">
          <div className="w-16 h-16 bg-red-100 dark:bg-red-900/30 rounded-full flex items-center justify-center mx-auto mb-4">
            <AlertCircle className="w-8 h-8 text-red-500" />
          </div>
          <h2 className="text-2xl font-bold text-zinc-900 dark:text-zinc-100 mb-2">
            Invalid Link
          </h2>
          <p className="text-zinc-600 dark:text-zinc-400 mb-6">
            This reset link is invalid or has expired.
          </p>
          <Link href="/forgot-password">
            <Button rightIcon={<ArrowRight className="w-4 h-4" />}>
              Request a new link
            </Button>
          </Link>
        </div>
      </AuthLayout>
    );
  }

  if (isSuccess) {
    return (
      <AuthLayout variant="reset">
        <div className="text-center py-4">
          <div className="w-16 h-16 bg-green-100 dark:bg-green-900/30 rounded-full flex items-center justify-center mx-auto mb-4">
            <Check className="w-8 h-8 text-green-500" />
          </div>
          <h2 className="text-2xl font-bold text-zinc-900 dark:text-zinc-100 mb-2">
            Password Reset!
          </h2>
          <p className="text-zinc-600 dark:text-zinc-400 mb-6">
            Your password has been successfully reset. Redirecting to sign in...
          </p>
          <Link href="/signin">
            <Button variant="outline" leftIcon={<ArrowLeft className="w-4 h-4" />}>
              Go to sign in
            </Button>
          </Link>
        </div>
      </AuthLayout>
    );
  }

  return (
    <AuthLayout variant="reset">
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-zinc-900 dark:text-zinc-100 mb-2">
          Reset your password
        </h1>
        <p className="text-zinc-600 dark:text-zinc-400">
          Create a new, strong password for your account.
        </p>
      </div>

      {displayError && (
        <div
          role="alert"
          aria-live="assertive"
          className="mb-6 p-4 bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900 rounded-xl"
        >
          <p className="text-sm text-red-600 dark:text-red-400">{displayError}</p>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <PasswordInput
            id="password"
            name="password"
            label="New password"
            placeholder="Create a strong password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            minLength={8}
            disabled={isLoading}
          />
          <PasswordRequirements password={password} />
        </div>

        <PasswordInput
          id="confirmPassword"
          name="confirmPassword"
          label="Confirm new password"
          placeholder="Confirm your password"
          value={confirmPassword}
          onChange={(e) => setConfirmPassword(e.target.value)}
          required
          minLength={8}
          disabled={isLoading}
          error={
            confirmPassword && !passwordsMatch ? 'Passwords do not match' : undefined
          }
        />

        <Button
          type="submit"
          fullWidth
          size="lg"
          isLoading={isLoading}
          disabled={!canSubmit}
          rightIcon={!isLoading ? <ArrowRight className="w-4 h-4" /> : undefined}
        >
          {isLoading ? 'Resetting...' : 'Reset password'}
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

function LoadingFallback() {
  return (
    <AuthLayout variant="reset">
      <div className="flex items-center justify-center py-12">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-orange-500" />
      </div>
    </AuthLayout>
  );
}

export default function ResetPasswordPage() {
  return (
    <Suspense fallback={<LoadingFallback />}>
      <ResetPasswordForm />
    </Suspense>
  );
}
