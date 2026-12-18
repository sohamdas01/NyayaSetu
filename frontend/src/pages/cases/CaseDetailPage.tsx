import React from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Calendar, ExternalLink, Users } from 'lucide-react';
import { getCase } from '@/api/client';
import {
  Badge,
  Button,
  Card,
  CardSkeleton,
  EmptyState,
  OutcomeBadge,
  PageHeader,
  RequestState,
} from '@/components';
import { formatDate } from '@/lib/format';
import { formatSectionId } from '@/lib/sections';
import type { CaseDetail } from '@/types/api';

interface CaseLocationState {
  highlightText?: string;
}

export const CaseDetailPage: React.FC = () => {
  const { id = '' } = useParams();
  const location = useLocation();
  const state = (location.state as CaseLocationState | null) ?? null;
  const highlightFragment = state?.highlightText?.slice(0, 60).toLowerCase() ?? '';

  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ['case', id],
    queryFn: () => getCase(id),
    enabled: Boolean(id),
  });

  const notFound = (
    <EmptyState
      title={`Judgment "${id}" not found`}
      description="This case ID is not in the indexed Supreme Court judgments."
      action={
        <Link to="/search">
          <Button variant="primary">Back to Research</Button>
        </Link>
      }
    />
  );

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <RequestState
        isLoading={isLoading}
        error={error}
        onRetry={() => refetch()}
        notFound={
          <>
            <PageHeader title="Judgment Detail" backTo={{ label: 'Back', path: '/search', preferHistory: true }} />
            {notFound}
          </>
        }
        loading={
          <>
            <PageHeader title="Loading judgment…" backTo={{ label: 'Back', path: '/search', preferHistory: true }} />
            <CardSkeleton />
            <CardSkeleton />
          </>
        }
      >
        {() => (data ? <CaseBody data={data} highlightFragment={highlightFragment} /> : null)}
      </RequestState>
    </div>
  );
};

const CaseBody: React.FC<{ data: CaseDetail; highlightFragment: string }> = ({
  data,
  highlightFragment,
}) => {
  return (
    <>
      <PageHeader
        title={data.title}
        subtitle={`Supreme Court of India · ${data.case_id}`}
        backTo={{ label: 'Back', path: '/search', preferHistory: true }}
        actions={
          data.source_url ? (
            <a href={data.source_url} target="_blank" rel="noopener noreferrer">
              <Button variant="primary" size="sm" rightIcon={<ExternalLink className="h-3.5 w-3.5" />}>
                View official PDF
              </Button>
            </a>
          ) : null
        }
      />

      {/* Metadata Card */}
      <Card padding="md" className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-4 text-xs sm:text-sm text-slate-600 dark:text-slate-300">
            <span className="inline-flex items-center gap-1.5">
              <Calendar className="h-4 w-4 text-slate-400" aria-hidden="true" />
              <time dateTime={data.date}>{formatDate(data.date)}</time>
            </span>
            {data.bench.length > 0 && (
              <span className="inline-flex items-center gap-1.5">
                <Users className="h-4 w-4 text-slate-400" aria-hidden="true" />
                <span>{data.bench.join(', ')}</span>
              </span>
            )}
          </div>
          <OutcomeBadge outcome={data.outcome} />
        </div>

        {data.sections.length > 0 && (
          <div className="flex flex-wrap items-center gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 mr-1">
              Cited sections:
            </span>
            {data.sections.map((sec) => (
              <Link
                key={sec}
                to={`/sections/${encodeURIComponent(sec)}`}
                className="focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 rounded-full"
              >
                <Badge variant="brand" className="font-mono hover:bg-brand-100 dark:hover:bg-brand-800">
                  {formatSectionId(sec)}
                </Badge>
              </Link>
            ))}
          </div>
        )}
      </Card>

      {/* Judgment Paragraphs */}
      <Card padding="lg" className="space-y-4">
        <h2 className="text-base font-bold text-slate-900 dark:text-slate-100 border-b border-slate-100 dark:border-slate-800 pb-2">
          Judgment Excerpts &amp; Rhetorical Roles
        </h2>

        {data.paragraphs.length === 0 ? (
          <EmptyState title="No paragraphs indexed" description="Open the official PDF to read the full judgment." />
        ) : (
          <div className="space-y-4">
            {data.paragraphs.map((para) => {
              const isMatched =
                Boolean(highlightFragment) &&
                para.text.toLowerCase().includes(highlightFragment.slice(0, 28));

              return (
                <div
                  key={para.no}
                  className={`p-4 rounded-xl border transition-colors ${
                    isMatched
                      ? 'border-brass-300 dark:border-brass-600/70 bg-brass-50/60 dark:bg-brass-700/15'
                      : 'border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950/60'
                  }`}
                >
                  <div className="flex items-center gap-2 mb-2 flex-wrap">
                    <span className="font-mono text-xs font-semibold text-slate-500 dark:text-slate-400">
                      Para {para.no}
                    </span>
                    {para.role && (
                      <Badge
                        variant={
                          para.role.toLowerCase() === 'conclusion'
                            ? 'success'
                            : para.role.toLowerCase() === 'issue'
                              ? 'brass'
                              : 'brand'
                        }
                      >
                        {para.role}
                      </Badge>
                    )}
                    {isMatched && <Badge variant="brass">Matched Passage</Badge>}
                  </div>
                  <p className="text-sm sm:text-base text-slate-800 dark:text-slate-200 leading-relaxed font-serif">
                    {para.text}
                  </p>
                </div>
              );
            })}
          </div>
        )}
      </Card>

    </>
  );
};
