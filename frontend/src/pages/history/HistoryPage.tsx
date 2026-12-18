import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Clock, Search, Trash2 } from 'lucide-react';
import { deleteHistoryItem, getHistory } from '@/api/client';
import { formatDateTime } from '@/lib/format';
import {
  Badge,
  Button,
  Card,
  CardSkeleton,
  EmptyState,
  ErrorBanner,
  PageHeader,
  RequestState,
} from '@/components';

export const HistoryPage: React.FC = () => {
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ['history'],
    queryFn: getHistory,
  });

  const deleteMutation = useMutation({
    mutationFn: deleteHistoryItem,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['history'] });
    },
  });

  const items = data?.items ?? [];

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <PageHeader
        title="Query History"
        subtitle="Re-open previous legal research queries. Only query text is stored; uploaded files and audio are never saved."
        actions={
          <Link to="/search">
            <Button size="sm" leftIcon={<Search className="h-3.5 w-3.5" />}>
              New research
            </Button>
          </Link>
        }
      />

      {deleteMutation.error && <ErrorBanner error={deleteMutation.error} />}

      <RequestState
        isLoading={isLoading}
        error={error}
        onRetry={() => refetch()}
        loading={
          <div className="space-y-3" aria-busy="true">
            <CardSkeleton />
            <CardSkeleton />
            <CardSkeleton />
          </div>
        }
      >
        {() =>
          items.length === 0 ? (
            <EmptyState
              title="No past queries yet"
              description="Your recent legal research and section lookups will appear here."
              action={
                <Link to="/search">
                  <Button leftIcon={<Search className="h-4 w-4" />}>Start researching</Button>
                </Link>
              }
            />
          ) : (
            <div className="space-y-3">
              {items.map((item) => (
                <Card key={item.query_id} interactive padding="md" className="flex items-start justify-between gap-4">
                  <button
                    type="button"
                    onClick={() => {
                      try {
                        sessionStorage.setItem(`nyayasetu_query_${item.query_id}`, item.query);
                      } catch {
                        // Ignore
                      }
                      navigate(`/results/${encodeURIComponent(item.query_id)}`);
                    }}
                    className="flex-1 text-left space-y-1.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 rounded-lg"
                  >
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge variant={item.route === 'lookup' ? 'brass' : 'brand'}>
                        {item.route === 'lookup' ? 'Quick lookup' : 'Research'}
                      </Badge>
                      <span className="inline-flex items-center gap-1 text-xs text-slate-500 dark:text-slate-400 font-mono">
                        <Clock className="h-3 w-3" aria-hidden="true" />
                        <time dateTime={item.created_at}>{formatDateTime(item.created_at)}</time>
                      </span>
                    </div>
                    <p className="text-sm sm:text-base font-medium text-slate-900 dark:text-slate-100 line-clamp-2">
                      {item.query}
                    </p>
                  </button>

                  <Button
                    variant="ghost"
                    size="sm"
                    aria-label={`Delete query ${item.query_id}`}
                    loading={
                      deleteMutation.isPending && deleteMutation.variables === item.query_id
                    }
                    onClick={() => deleteMutation.mutate(item.query_id)}
                    className="text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 shrink-0"
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </Card>
              ))}
            </div>
          )
        }
      </RequestState>
    </div>
  );
};
