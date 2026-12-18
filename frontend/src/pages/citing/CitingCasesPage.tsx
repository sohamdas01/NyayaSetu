import React from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Search } from 'lucide-react';
import { getCitingCases } from '@/api/client';
import { Button, CardSkeleton, EmptyState, PageHeader, RequestState } from '@/components';
import { CaseCard } from '@/pages/results/CaseCard';
import { formatSectionId } from '@/lib/sections';

/** /citing?sections=IPC-302 — judgments citing a section or its mapped equivalent. */
export const CitingCasesPage: React.FC = () => {
  const [params] = useSearchParams();
  const ids = (params.get('sections') ?? '')
    .split(',')
    .map((id) => id.trim())
    .filter(Boolean);

  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ['citing', ids],
    queryFn: () => getCitingCases(ids),
    enabled: ids.length > 0,
  });

  const label = (data?.sections ?? ids).map(formatSectionId).join(' or ');
  const back = { label: 'Back', path: '/sections', preferHistory: true };

  if (ids.length === 0) {
    return (
      <div className="max-w-4xl mx-auto space-y-6">
        <PageHeader title="Judgments citing a section" backTo={back} />
        <EmptyState
          title="No section chosen"
          description="Open a section and use “Find judgments citing…” to list the judgments that cite it."
          action={
            <Link to="/sections">
              <Button>Browse sections</Button>
            </Link>
          }
        />
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <PageHeader
        title={`Judgments citing ${label}`}
        subtitle="Supreme Court judgments whose cited sections include this provision or its mapped equivalent."
        backTo={back}
      />

      <RequestState
        isLoading={isLoading}
        error={error}
        onRetry={() => refetch()}
        loading={
          <div className="space-y-3" aria-busy="true">
            <CardSkeleton />
            <CardSkeleton />
          </div>
        }
      >
        {() =>
          !data || data.cases.length === 0 ? (
            <EmptyState
              title={`No indexed judgments cite ${label}`}
              description="Try the corresponding old or new section, or describe the facts on the Research page."
              action={
                <Link to="/search">
                  <Button leftIcon={<Search className="h-4 w-4" />}>Go to Research</Button>
                </Link>
              }
            />
          ) : (
            <div className="space-y-3">
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                {data.cases.length} {data.cases.length === 1 ? 'judgment' : 'judgments'}
              </p>
              {data.cases.map((item) => (
                <CaseCard key={item.case_id} item={item} showScore={false} />
              ))}
            </div>
          )
        }
      </RequestState>
    </div>
  );
};
