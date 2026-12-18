import React from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { ArrowLeftRight } from 'lucide-react';
import { getSection } from '@/api/client';
import { Card, RequestState, SectionStatusBadge, Skeleton } from '@/components';
import { formatSectionId, isRepealedLaw, isRepealedStatus } from '@/lib/sections';
import type { QueryResponse } from '@/types/api';

interface MappedSide {
  id: string;
  title: string;
  status?: string;
}

/** The section a lookup answer is about: its first cited section. */
function lookupSectionId(data: QueryResponse): string | undefined {
  return (
    data.citations.find((c) => c.type === 'section')?.id ?? data.possible_sections[0]?.ipc ?? undefined
  );
}

function isRepealed(side: MappedSide): boolean {
  return side.status ? isRepealedStatus(side.status) : isRepealedLaw(side.id);
}

const SideBox: React.FC<{ side: MappedSide }> = ({ side }) => (
  <Link
    to={`/sections/${encodeURIComponent(side.id)}`}
    className="flex-1 min-w-0 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800/50 p-3 space-y-1.5 hover:border-brand-300 dark:hover:border-brand-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500"
  >
    <div className="flex flex-wrap items-center justify-between gap-2">
      <span className="font-mono font-bold text-brand-900 dark:text-brand-200 whitespace-nowrap">
        {formatSectionId(side.id)}
      </span>
      <SectionStatusBadge sectionId={side.id} status={side.status} />
    </div>
    <p className="text-xs text-slate-700 dark:text-slate-300">{side.title}</p>
  </Link>
);

/** Quick lookup: the section and its old/new-code equivalent, side by side. */
export const LookupMappingCard: React.FC<{ data: QueryResponse }> = ({ data }) => {
  const { t } = useTranslation();
  const sectionId = lookupSectionId(data);

  const query = useQuery({
    queryKey: ['section', sectionId],
    queryFn: () => getSection(sectionId!),
    enabled: Boolean(sectionId),
  });

  if (!sectionId) return null;

  return (
    <Card padding="md" className="space-y-4 print-break-avoid">
      <div className="flex items-center gap-2">
        <ArrowLeftRight className="h-4 w-4 text-brass-600 dark:text-brass-400" aria-hidden="true" />
        <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
          {t('results.mapping.title')}
        </h2>
      </div>

      <RequestState
        isLoading={query.isLoading}
        error={query.error}
        onRetry={() => query.refetch()}
        loading={<Skeleton className="h-20 w-full" />}
      >
        {() => {
          const detail = query.data;
          if (!detail) return null;
          const sides: MappedSide[] = [
            { id: detail.section_id, title: detail.title, status: detail.status },
            ...detail.equivalents.map((eq) => ({ id: eq.section_id, title: eq.title })),
          ];
          // Old code on the left, new code on the right.
          const older = sides.filter(isRepealed);
          const newer = sides.filter((s) => !isRepealed(s));
          const ordered = [...older, ...newer];

          return (
            <div className="space-y-2">
              <div className="flex flex-col sm:flex-row sm:items-stretch gap-2">
                {ordered.map((side, idx) => (
                  <React.Fragment key={side.id}>
                    {idx > 0 && (
                      <span
                        className="self-center text-brass-600 dark:text-brass-400 font-bold"
                        aria-hidden="true"
                      >
                        ↔
                      </span>
                    )}
                    <SideBox side={side} />
                  </React.Fragment>
                ))}
              </div>
              {detail.equivalents.length === 0 && (
                <p className="text-xs text-slate-500 dark:text-slate-400">{t('results.mapping.none')}</p>
              )}
              {detail.equivalents[0]?.note && (
                <p className="text-xs text-slate-600 dark:text-slate-400">{detail.equivalents[0].note}</p>
              )}
            </div>
          );
        }}
      </RequestState>
    </Card>
  );
};
