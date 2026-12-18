import React from 'react';
import { useTranslation } from 'react-i18next';
import { Info } from 'lucide-react';
import { formatDate } from '@/lib/format';

export interface DisclaimerProps {
  dataAsOf?: string;
  compact?: boolean;
  className?: string;
}

export const Disclaimer: React.FC<DisclaimerProps> = ({
  dataAsOf,
  compact = false,
  className = '',
}) => {
  const { t } = useTranslation();
  return (
    <div
      className={`rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-100/80 dark:bg-slate-900/80 text-slate-600 dark:text-slate-400 ${
        compact ? 'px-3 py-2 text-xs' : 'px-4 py-3 text-xs sm:text-sm'
      } flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1.5 ${className}`}
    >
      <div className="flex items-center gap-2">
        <Info className="h-4 w-4 text-brand-700 dark:text-brand-400 shrink-0" aria-hidden="true" />
        <span>{t('disclaimer.text')}</span>
      </div>
      {dataAsOf && (
        <span className="font-mono text-xs text-slate-500 dark:text-slate-400 shrink-0">
          {t('disclaimer.dataAsOf', { date: formatDate(dataAsOf) })}
        </span>
      )}
    </div>
  );
};
