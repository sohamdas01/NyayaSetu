import React from 'react';
import { Loader2 } from 'lucide-react';
import { isNotFoundError } from '@/api/client';
import { ErrorBanner } from './ErrorBanner';

export interface RequestStateProps {
  isLoading: boolean;
  error: unknown;
  /** Shown with every error except 404. */
  onRetry?: () => void;
  /** Replaces the default spinner while loading. */
  loading?: React.ReactNode;
  loadingLabel?: string;
  /** Shown instead of the error banner when the backend answered HTTP 404. */
  notFound?: React.ReactNode;
  /** Rendered only once loading has finished without an error. */
  children: () => React.ReactNode;
}

/**
 * The one loading / error / content switch used by every page, so a failed
 * request never shows "0 results" or an empty state next to the error.
 */
export const RequestState: React.FC<RequestStateProps> = ({
  isLoading,
  error,
  onRetry,
  loading,
  loadingLabel = 'Loading…',
  notFound,
  children,
}) => {
  if (isLoading) {
    return (
      <>
        {loading ?? (
          <div
            role="status"
            aria-live="polite"
            className="flex items-center justify-center gap-2 py-12 text-sm text-slate-500 dark:text-slate-400"
          >
            <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" />
            <span>{loadingLabel}</span>
          </div>
        )}
      </>
    );
  }

  if (error) {
    if (notFound && isNotFoundError(error)) return <>{notFound}</>;
    const shown =
      error instanceof Error || typeof error === 'string' ? error : 'Something went wrong. Please try again.';
    return <ErrorBanner error={shown} onRetry={onRetry} />;
  }

  return <>{children()}</>;
};
