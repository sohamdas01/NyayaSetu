import React from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ArrowLeftRight, ArrowRight, Search } from 'lucide-react';
import { getSection } from '@/api/client';
import {
  Button,
  Card,
  CardSkeleton,
  EmptyState,
  PageHeader,
  RequestState,
  SectionStatusBadge,
  Skeleton,
} from '@/components';
import { formatSectionId } from '@/lib/sections';
import type { SectionDetail, SectionEquivalent } from '@/types/api';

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

const TEXT_BOX =
  'text-sm sm:text-base text-slate-700 dark:text-slate-200 leading-relaxed font-serif bg-slate-50 dark:bg-slate-950 p-4 rounded-xl border border-slate-200 dark:border-slate-800';

/** One mapped equivalent with its own full text, fetched separately. */
const EquivalentText: React.FC<{ eq: SectionEquivalent }> = ({ eq }) => {
  const { data, isLoading, error } = useQuery({
    queryKey: ['section', eq.section_id],
    queryFn: () => getSection(eq.section_id),
  });

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-2">
        <Link
          to={`/sections/${encodeURIComponent(eq.section_id)}`}
          className="inline-flex items-center gap-1 font-mono font-bold text-base text-brand-900 dark:text-brass-200 hover:underline"
        >
          {formatSectionId(eq.section_id)}
          <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
        </Link>
        <SectionStatusBadge sectionId={eq.section_id} status={data?.status} />
      </div>
      <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">{data?.title ?? eq.title}</h3>
      {eq.note && <p className="text-xs text-brass-700 dark:text-brass-300">{eq.note}</p>}
      {isLoading ? (
        <div className="space-y-2" aria-busy="true">
          <Skeleton className="h-4 w-full" />
          <Skeleton className="h-4 w-5/6" />
          <Skeleton className="h-4 w-2/3" />
        </div>
      ) : data ? (
        <p className={TEXT_BOX}>{data.text}</p>
      ) : (
        <p className="text-xs text-slate-500 dark:text-slate-400">
          {error ? 'The full text could not be loaded. ' : ''}
          Open the section to read it.
        </p>
      )}
    </div>
  );
};

const SectionBody: React.FC<{ data: SectionDetail }> = ({ data }) => {
  const navigate = useNavigate();
  const allIds = [data.section_id, ...data.equivalents.map((e) => e.section_id)];
  const citingLabel = `Find judgments citing ${allIds.map(formatSectionId).join(' or ')}`;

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
            onClick={() => navigate(`/citing?sections=${encodeURIComponent(data.section_id)}`)}
          >
            {citingLabel}
          </Button>
        }
      />

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-start">
        {/* Left column: requested section */}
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
            <SectionStatusBadge sectionId={data.section_id} status={data.status} />
          </div>

          <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">{data.title}</h3>
          <p className={TEXT_BOX}>{data.text}</p>
        </Card>

        {/* Right column: full text of each mapped equivalent */}
        <Card padding="lg" className="space-y-4">
          <div className="border-b border-slate-100 dark:border-slate-800 pb-3">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Corresponding Provision{data.equivalents.length === 1 ? '' : 's'}
            </span>
            <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100 mt-0.5 flex items-center gap-2">
              <ArrowLeftRight className="h-4 w-4 text-brass-600 dark:text-brass-400" aria-hidden="true" />
              <span>Statutory Equivalent</span>
            </h2>
          </div>

          {data.equivalents.length === 0 ? (
            <EmptyState
              title="No mapped equivalent"
              description="This provision does not have a corresponding IPC↔BNS / CrPC↔BNSS / IEA↔BSA cross-mapping."
            />
          ) : (
            <div className="space-y-6 divide-y divide-slate-100 dark:divide-slate-800 [&>*+*]:pt-6">
              {data.equivalents.map((eq) => (
                <EquivalentText key={eq.section_id} eq={eq} />
              ))}
            </div>
          )}
        </Card>
      </div>
    </>
  );
};
