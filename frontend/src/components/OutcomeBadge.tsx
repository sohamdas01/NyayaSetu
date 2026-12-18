import React from 'react';
import { OUTCOMES, type Outcome } from '@/lib/outcomes';
import { Badge, type BadgeProps } from './Badge';

export interface OutcomeBadgeProps {
  outcome: string;
  className?: string;
}

const VARIANTS: Record<Outcome, NonNullable<BadgeProps['variant']>> = {
  'Appeal allowed': 'success',
  'Appeal dismissed': 'danger',
  'Partly allowed': 'warning',
  'Disposed of': 'brand',
  Unknown: 'neutral',
};

export const OutcomeBadge: React.FC<OutcomeBadgeProps> = ({ outcome, className = '' }) => {
  const known = OUTCOMES.find((o) => o.toLowerCase() === outcome.trim().toLowerCase());
  return (
    <Badge variant={known ? VARIANTS[known] : 'neutral'} className={className}>
      {known ?? (outcome || 'Unknown')}
    </Badge>
  );
};
