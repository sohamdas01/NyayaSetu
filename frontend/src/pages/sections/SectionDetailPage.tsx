import React from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ArrowLeftRight, ArrowRight, Search } from 'lucide-react';
import { getSection } from '@/api/client';
import {
  Badge,
  Button,
  Card,
  CardSkeleton,
  EmptyState,
  PageHeader,
  RequestState,
} from '@/components';
import { formatSectionId, isRepealedStatus } from '@/lib/sections';
import type { SectionDetail } from '@/types/api';

export const SectionDetailPage: React.FC = () => {
  const { id = '' } = useParams();

  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ['section', id],
    queryFn: () => getSection(id),
    enabled: Boolean(id),
  });

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      <RequestState
        isLoading={isLoading}
        error={error}
        onRetry={() => refetch()}
        loading={
          <>
            <PageHeader title="Loading section…" backTo={{ label: 'All Sections', path: '/sections' }} />
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <CardSkeleton />
              <CardSkeleton />
            </div>
          </>
        }
        notFound={
          <>
            <PageHeader title="Section Details" backTo={{ label: 'All Sections', path: '/sections' }} />
            <EmptyState
              title={`Section "${formatSectionId(id)}" not found`}
              description="This provision is not in the statutory index. Check the format, e.g. IPC 302, BNS 103(1) or Article 21."
              action={
                <Link to="/sections">
                  <Button variant="primary">Browse all sections</Button>
                </Link>
              }
            />
          </>
        }
      >
        {() => (data ? <SectionBody data={data} /> : null)}
      </RequestState>
    </div>
  );
};

const SectionBody: React.FC<{ data: SectionDetail }> = ({ data }) => {
  const navigate = useNavigate();
  const isRepealed = isRepealedStatus(data.status);
  const allIds = [data.section_id, ...data.equivalents.map((e) => e.section_id)];
  const combinedQuery = `Find judgments citing ${allIds.map(formatSectionId).join(' or ')}`;

  return (
    <>
      <PageHeader
        title={formatSectionId(data.section_id)}
        subtitle={data.title}
        backTo={{ label: 'Back to Converter', path: '/sections' }}
        actions={
          <Button
            variant="primary"
            leftIcon={<Search className="h-4 w-4" />}
            onClick={() => navigate(`/search?q=${encodeURIComponent(combinedQuery)}`)}
          >
            Find judgments citing either
          </Button>
        }
      />

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-start">
        {/* Left column: Requested Section */}
        <Card padding="lg" className="space-y-4">
          <div className="flex items-center justify-between gap-2 border-b border-slate-100 dark:border-slate-800 pb-3">
            <div>
              <span className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Requested Provision
              </span>
              <h2 className="text-lg font-bold font-mono text-brand-900 dark:text-brand-200 mt-0.5">
                {formatSectionId(data.section_id)}
              </h2>
            </div>
            <Badge variant={isRepealed ? 'warning' : 'success'}>
              {isRepealed ? 'Repealed' : 'In force'}
            </Badge>
          </div>

          <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            {data.title}
          </h3>
          <p className="text-sm sm:text-base text-slate-700 dark:text-slate-200 leading-relaxed font-serif bg-slate-50 dark:bg-slate-950 p-4 rounded-xl border border-slate-200 dark:border-slate-800">
            {data.text}
          </p>
        </Card>

        {/* Right column: Mapped Equivalents */}
        <Card padding="lg" className="space-y-4">
          <div className="flex items-center justify-between gap-2 border-b border-slate-100 dark:border-slate-800 pb-3">
            <div>
              <span className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Corresponding Provision(s)
              </span>
              <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100 mt-0.5 flex items-center gap-2">
                <ArrowLeftRight className="h-4 w-4 text-brass-600 dark:text-brass-400" aria-hidden="true" />
                <span>Statutory Equivalents</span>
              </h2>
            </div>
          </div>

          {data.equivalents.length === 0 ? (
            <EmptyState
              title="No mapped equivalent"
              description="This provision does not have a corresponding IPC↔BNS / CrPC↔BNSS / IEA↔BSA cross-mapping."
            />
          ) : (
            <div className="space-y-3">
              {data.equivalents.map((eq) => (
                <div
                  key={eq.section_id}
                  className="p-4 rounded-xl border border-brass-200 dark:border-brass-700/50 bg-brass-50/40 dark:bg-brass-700/10 space-y-2"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono font-bold text-base text-brand-900 dark:text-brass-200">
                      {formatSectionId(eq.section_id)}
                    </span>
                    <Badge variant={isRepealed ? 'success' : 'warning'}>
                      {isRepealed ? 'In force' : 'Repealed'}
                    </Badge>
                  </div>
                  <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                    {eq.title}
                  </p>
                  <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-300">{eq.note}</p>
                  <div className="pt-1">
                    <Link
                      to={`/sections/${encodeURIComponent(eq.section_id)}`}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-brand-700 dark:text-brand-300 hover:text-brand-900 dark:hover:text-brand-200"
                    >
                      <span>Open full text for {formatSectionId(eq.section_id)}</span>
                      <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>

    </>
  );
};
