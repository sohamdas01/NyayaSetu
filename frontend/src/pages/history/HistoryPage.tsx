import React, { useEffect, useRef, useState } from 'react';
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
import type { HistoryItem, HistoryResponse } from '@/types/api';

/** How long a deleted row can be restored with Undo. */
const UNDO_MS = 5000;

function shorten(text: string, max = 80): string {
  return text.length > max ? `${text.slice(0, max - 1)}…` : text;
}

export const HistoryPage: React.FC = () => {
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ['history'],
    queryFn: getHistory,
  });

  const deleteMutation = useMutation({
    mutationFn: deleteHistoryItem,
    // Remove the row from the cache right away; refetch to restore it on failure.
    onMutate: (queryId: string) => {
      queryClient.setQueryData<HistoryResponse>(['history'], (old) =>
        old ? { items: old.items.filter((i) => i.query_id !== queryId) } : old,
      );
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ['history'] });
    },
  });

  // A deleted row is hidden at once, and only deleted on the server once the
  // Undo window has passed.
  const [pendingDelete, setPendingDelete] = useState<HistoryItem | null>(null);
  const pendingRef = useRef<HistoryItem | null>(null);
  const timerRef = useRef<number | null>(null);

  const clearTimer = () => {
    if (timerRef.current) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  };

  const commitPending = () => {
    clearTimer();
    const item = pendingRef.current;
    pendingRef.current = null;
    setPendingDelete(null);
    if (item) deleteMutation.mutate(item.query_id);
  };

  const requestDelete = (item: HistoryItem) => {
    if (pendingRef.current) commitPending(); // a second delete confirms the first
    pendingRef.current = item;
    setPendingDelete(item);
    timerRef.current = window.setTimeout(commitPending, UNDO_MS);
  };

  const undoDelete = () => {
    clearTimer();
    pendingRef.current = null;
    setPendingDelete(null);
  };

  // Leaving the page confirms a pending delete instead of dropping it.
  useEffect(
    () => () => {
      if (timerRef.current) window.clearTimeout(timerRef.current);
      const item = pendingRef.current;
      pendingRef.current = null;
      if (item) {
        deleteHistoryItem(item.query_id)
          .catch(() => undefined)
          .finally(() => queryClient.invalidateQueries({ queryKey: ['history'] }));
      }
    },
    [queryClient],
  );

  const items = (data?.items ?? []).filter((i) => i.query_id !== pendingDelete?.query_id);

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
                    aria-label={`Delete query: ${shorten(item.query)}`}
                    title="Delete"
                    onClick={() => requestDelete(item)}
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

      {pendingDelete && (
        <div
          role="status"
          aria-live="polite"
          className="no-print fixed bottom-4 left-1/2 -translate-x-1/2 z-40 flex items-center gap-4 max-w-[calc(100%-2rem)] rounded-xl bg-slate-900 dark:bg-slate-800 text-white px-4 py-3 shadow-xl text-sm"
        >
          <span className="truncate">Query deleted.</span>
          <button
            type="button"
            onClick={undoDelete}
            className="shrink-0 font-semibold text-brass-300 hover:text-brass-200 underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brass-400 rounded"
          >
            Undo
          </button>
        </div>
      )}
    </div>
  );
};
