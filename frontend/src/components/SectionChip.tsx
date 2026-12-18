import React from 'react';
import { useTranslation } from 'react-i18next';
import { ArrowRight, HelpCircle } from 'lucide-react';
import { formatSectionId } from '@/lib/sections';

export interface SectionChipProps {
  ipc: string;
  bns: string | null;
  title?: string;
  muted?: boolean;
  onClick?: () => void;
  className?: string;
}

export const SectionChip: React.FC<SectionChipProps> = ({
  ipc,
  bns,
  title,
  muted = false,
  onClick,
  className = '',
}) => {
  const { t } = useTranslation();
  const label = bns
    ? `${formatSectionId(ipc)} ${t('results.sectionChip.to')} ${formatSectionId(bns)}${title ? ` — ${title}` : ''}`
    : `${formatSectionId(ipc)} — ${t('results.sectionChip.otherAct')}`;

  const baseClasses = `inline-flex flex-wrap items-center gap-1.5 px-2.5 py-1 rounded-lg border text-xs font-medium transition-colors text-left ${
    muted
      ? 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100 dark:bg-slate-800/70 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800'
      : 'bg-brand-50 border-brand-200 text-brand-900 hover:bg-brand-100 dark:bg-brand-900/40 dark:border-brand-700 dark:text-brand-100 dark:hover:bg-brand-900/70'
  } ${onClick ? 'cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500' : ''} ${className}`;

  const content = (
    <>
      <span className="font-mono font-semibold">{formatSectionId(ipc)}</span>
      {bns ? (
        <>
          <ArrowRight className="h-3 w-3 shrink-0 text-brand-600 dark:text-brand-300" aria-hidden="true" />
          <span className="font-mono font-semibold text-brass-700 dark:text-brass-300">
            {formatSectionId(bns)}
          </span>
        </>
      ) : (
        <span className="inline-flex items-center gap-1 text-amber-700 dark:text-amber-300 font-normal">
          <HelpCircle className="h-3 w-3 shrink-0" aria-hidden="true" />
          <span>{t('results.sectionChip.otherAct')}</span>
        </span>
      )}
    </>
  );

  if (onClick) {
    return (
      <button type="button" onClick={onClick} aria-label={label} title={title} className={baseClasses}>
        {content}
      </button>
    );
  }

  return (
    <span title={title} className={baseClasses}>
      {content}
    </span>
  );
};
