import React from 'react';
import { Badge } from './Badge';

export interface OutcomeBadgeProps {
  outcome: string;
  className?: string;
}

export const OutcomeBadge: React.FC<OutcomeBadgeProps> = ({ outcome, className = '' }) => {
  const normalized = outcome.trim().toLowerCase();
  let variant: 'danger' | 'success' | 'brand' | 'neutral' = 'neutral';

  if (normalized.includes('dismissed')) {
    variant = 'danger';
  } else if (normalized.includes('allowed')) {
    variant = 'success';
  } else if (normalized.includes('disposed')) {
    variant = 'brand';
  }

  return (
    <Badge variant={variant} className={className}>
      {outcome || 'Unknown'}
    </Badge>
  );
};
