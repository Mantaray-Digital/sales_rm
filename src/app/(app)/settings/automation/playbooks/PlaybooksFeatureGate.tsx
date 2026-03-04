'use client';

import { ReactNode } from 'react';
import { FeatureGate } from '@/components/billing';

interface PlaybooksFeatureGateProps {
  children: ReactNode;
}

export function PlaybooksFeatureGate({ children }: PlaybooksFeatureGateProps) {
  return (
    <FeatureGate feature="hasPlaybooks" requiredPlan="PRO">
      {children}
    </FeatureGate>
  );
}
