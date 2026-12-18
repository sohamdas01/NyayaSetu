import React from 'react';
import { Link, useParams } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { RotateCw, Search } from 'lucide-react';
import { getSavedQuery } from '@/api/client';
import { Badge, Button, EmptyState, PageHeader, RequestState } from '@/components';
import { AnswerPanel } from './AnswerPanel';
import { CaseCard } from './CaseCard';
import { LookupMappingCard } from './LookupMappingCard';
import { PossibleSectionsPanel } from './PossibleSectionsPanel';
import { ResearchLoadingState } from './ResearchLoadingState';
import type { QueryResponse } from '@/types/api';

export const ResultsPage: React.FC = () => {
  const { t } = useTranslation();
  const { queryId = '' } = useParams();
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
    queryFn: () => getSavedQuery(queryId),
    initialData: cachedData,
    enabled: Boolean(queryId) && !cachedData,
  });

  const routeChip = data ? (
    <Badge variant={data.route === 'lookup' ? 'brass' : 'brand'}>
      {data.route === 'lookup' ? t('common.quickLookup') : t('common.research')}
    </Badge>
  ) : null;

  return (
    <div className="space-y-6">
      <PageHeader
        title={t('results.title')}
        subtitle={
          storedPrompt
            ? t('results.querySubtitle', {
                query: `${storedPrompt.slice(0, 140)}${storedPrompt.length > 140 ? '…' : ''}`,
              })
            : data
              ? t('results.queryIdSubtitle', { id: data.query_id })
              : undefined
        }
        backTo={{ label: t('results.newSearch'), path: '/search' }}
        actions={
          data ? (
            <>
              {routeChip}
              <Link to="/search">
                <Button variant="secondary" size="sm" leftIcon={<Search className="h-3.5 w-3.5" />}>
                  {t('results.refine')}
                </Button>
              </Link>
            </>
          ) : null
        }
      />

      <RequestState
        isLoading={isLoading}
        error={error}
        onRetry={() => refetch()}
        loading={<ResearchLoadingState />}
        notFound={
          <EmptyState
            title={t('results.notCachedTitle')}
            description={t('results.notCachedText')}
            action={
              <div className="flex flex-wrap justify-center gap-3">
                {storedPrompt && (
                  <Link to={`/search?q=${encodeURIComponent(storedPrompt)}`}>
                    <Button leftIcon={<RotateCw className="h-4 w-4" />}>{t('results.runAgain')}</Button>
                  </Link>
                )}
                <Link to="/search">
                  <Button variant={storedPrompt ? 'secondary' : 'primary'} leftIcon={<Search className="h-4 w-4" />}>
                    {t('results.newSearch')}
                  </Button>
                </Link>
              </div>
            }
          />
        }
      >
        {() =>
          data ? (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              <div className="lg:col-span-7 space-y-6">
                <AnswerPanel data={data} />
              </div>

              <div className="lg:col-span-5 space-y-6">
                {data.route === 'lookup' ? (
                  <LookupMappingCard data={data} />
                ) : (
                  <PossibleSectionsPanel sections={data.possible_sections} />
                )}

                {/* A quick lookup answers from the statute alone, so it may have no cases. */}
                {(data.route === 'research' || data.similar_cases.length > 0) && (
                  <section className="space-y-3">
                    <div className="flex items-center justify-between">
                      <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
                        {t('results.similarTitle')}
                      </h2>
                      <span className="text-xs font-mono text-slate-500 dark:text-slate-400">
                        {t('results.found', { count: data.similar_cases.length })}
                      </span>
                    </div>

                    {data.similar_cases.length === 0 ? (
                      <EmptyState
                        title={t('results.noCasesTitle')}
                        description={t('results.noCasesText')}
                      />
                    ) : (
                      <div className="space-y-3">
                        {data.similar_cases.map((item) => (
                          <CaseCard key={item.case_id} item={item} />
                        ))}
                      </div>
                    )}
                  </section>
                )}
              </div>
            </div>
          ) : null
        }
      </RequestState>
    </div>
  );
};
