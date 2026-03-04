'use client';

import { Check, X } from 'lucide-react';

interface PasswordRequirementsProps {
  password: string;
  showRequirements?: boolean;
}

interface Requirement {
  label: string;
  test: (password: string) => boolean;
}

const requirements: Requirement[] = [
  { label: 'At least 8 characters', test: (p) => p.length >= 8 },
  { label: 'One uppercase letter', test: (p) => /[A-Z]/.test(p) },
  { label: 'One lowercase letter', test: (p) => /[a-z]/.test(p) },
  { label: 'One number', test: (p) => /\d/.test(p) },
];

export function PasswordRequirements({ password, showRequirements = true }: PasswordRequirementsProps) {
  if (!showRequirements || !password) return null;

  return (
    <div className="mt-2 space-y-1">
      {requirements.map((req, index) => {
        const passed = req.test(password);
        return (
          <div
            key={index}
            className={`flex items-center gap-2 text-xs transition-colors ${
              passed 
                ? 'text-green-600 dark:text-green-400' 
                : 'text-zinc-400 dark:text-zinc-500'
            }`}
          >
            {passed ? (
              <Check className="w-3 h-3" />
            ) : (
              <X className="w-3 h-3" />
            )}
            <span>{req.label}</span>
          </div>
        );
      })}
    </div>
  );
}

export function validatePassword(password: string): { valid: boolean; errors: string[] } {
  const errors: string[] = [];
  
  requirements.forEach((req) => {
    if (!req.test(password)) {
      errors.push(req.label);
    }
  });

  return {
    valid: errors.length === 0,
    errors,
  };
}
