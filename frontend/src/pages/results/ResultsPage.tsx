import React from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Search } from 'lucide-react';
import { getCachedMockQuery, postQuery, USE_MOCKS } from '@/api/client';
import { Button, EmptyState, ErrorBanner, PageHeader } from '@/components';
import { AnswerPanel } from './AnswerPanel';
import { CaseCard } from './CaseCard';
import { PossibleSectionsPanel } from './PossibleSectionsPanel';
import { ResearchLoadingState } from './ResearchLoadingState';
import type { QueryResponse } from '@/types/api';

export const ResultsPage: React.FC = () => {
  const { queryId = '' } = useParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  let storedPrompt = '';
  try {
    storedPrompt = sessionStorage.getItem(`nyayasetu_query_${queryId}`) || '';
  } catch {
    storedPrompt = '';
  }

  const cachedData = queryClient.getQueryData<QueryResponse>(['query', queryId]);

  const { data, isLoading, error, refetch } = useQuery<QueryResponse>({
    queryKey: ['query', queryId],
    initialData: cachedData,
    queryFn: async () => {
      if (USE_MOCKS) {
        const mockHit = getCachedMockQuery(queryId);
        if (mockHit) return mockHit;
      }
      if (storedPrompt) {
        return postQuery({ query: storedPrompt, top_k_cases: 5 });
      }
      throw new Error('This research result is no longer in cache. Run a new search to view results.');
    },
    enabled: Boolean(queryId) && !cachedData,
    retry: false,
  });

  if (isLoading) {
    return (
      <div className="space-y-6">
        <PageHeader
          title="Research Results"
          backTo={{ label: 'Back to Search', path: '/search' }}
        />
        <ResearchLoadingState />
      </div>
    );
  }

  if (error) {
    return (
      <div className="max-w-3xl mx-auto space-y-6">
        <PageHeader
          title="Research Results"
          backTo={{ label: 'Back to Search', path: '/search' }}
        />
        <ErrorBanner error={error} onRetry={() => refetch()} />
        <Button variant="secondary" onClick={() => navigate('/search')}>
          Start a new search
        </Button>
      </div>
    );
  }

  if (!data) {
    return (
      <EmptyState
        title="Result not found"
        description="We couldn't find that research query. Try running a new search."
        action={
          <Link to="/search">
            <Button leftIcon={<Search className="h-4 w-4" />}>Go to Search</Button>
          </Link>
        }
      />
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Research Results"
        subtitle={
          storedPrompt
            ? `Query: "${storedPrompt.slice(0, 140)}${storedPrompt.length > 140 ? '…' : ''}"`
            : `Query ID: ${data.query_id}`
        }
        backTo={{ label: 'New search', path: '/search' }}
        actions={
          <Link to="/search">
            <Button variant="secondary" size="sm" leftIcon={<Search className="h-3.5 w-3.5" />}>
              Refine query
            </Button>
          </Link>
        }
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-7 space-y-6">
          <AnswerPanel data={data} />
        </div>

        <div className="lg:col-span-5 space-y-6">
          <PossibleSectionsPanel sections={data.possible_sections} />

          <section className="space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
                Similar Supreme Court Judgments
              </h2>
              <span className="text-xs font-mono text-slate-500 dark:text-slate-400">
                {data.similar_cases.length} found
              </span>
            </div>

            {data.similar_cases.length === 0 ? (
              <EmptyState
                title="No matching precedents"
                description="Try adding more factual details (dates, offence conduct, or statutory provisions) and run the search again."
              />
            ) : (
              <div className="space-y-3">
                {data.similar_cases.map((item) => (
                  <CaseCard key={item.case_id} item={item} />
                ))}
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
};
