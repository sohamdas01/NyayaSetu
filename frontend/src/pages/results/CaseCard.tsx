import React from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { ArrowUpRight } from 'lucide-react';
import { formatSectionId } from '@/lib/sections';
import type { SimilarCase } from '@/types/api';
import { Badge, Card, OutcomeBadge } from '@/components';

interface CaseCardProps {
  item: SimilarCase;
  /** Hide the "% match" score, e.g. in a list of judgments citing a section. */
  showScore?: boolean;
}

export const CaseCard: React.FC<CaseCardProps> = ({ item, showScore = true }) => {
  const { t } = useTranslation();
  const matchPct = Math.round(Math.max(0, Math.min(1, item.score)) * 100);

  return (
    <Card interactive padding="md" className="space-y-3 print-break-avoid">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <Link
            to={`/cases/${encodeURIComponent(item.case_id)}`}
            state={{ highlightText: item.snippet }}
            className="group inline-flex items-start gap-1 text-sm sm:text-base font-semibold text-brand-900 dark:text-brand-200 hover:text-brand-700 dark:hover:text-brand-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 rounded"
          >
            <span className="leading-snug">{item.title}</span>
            <ArrowUpRight
              className="h-4 w-4 shrink-0 mt-0.5 opacity-60 group-hover:opacity-100"
              aria-hidden="true"
            />
          </Link>
          <p className="text-xs text-slate-500 dark:text-slate-400 font-mono mt-0.5">
            {item.case_id} · {item.year}
          </p>
        </div>
        <div className="flex flex-col items-end gap-1 shrink-0">
          <OutcomeBadge outcome={item.outcome} />
          {showScore && (
            <span className="text-[11px] font-mono font-semibold text-emerald-700 dark:text-emerald-400">
              {t('results.match', { pct: matchPct })}
            </span>
          )}
        </div>
      </div>

      <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-300 leading-relaxed line-clamp-3">
        {item.snippet}
      </p>

      {item.sections.length > 0 && (
        <div className="flex flex-wrap gap-1.5 pt-1">
          {item.sections.map((sec) => (
            <Link
              key={sec}
              to={`/sections/${encodeURIComponent(sec)}`}
              className="focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 rounded-full"
            >
              <Badge
                variant="neutral"
                className="font-mono hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors"
              >
                {formatSectionId(sec)}
              </Badge>
            </Link>
          ))}
        </div>
      )}
    </Card>
  );
};
