import React from 'react';
import { AlertTriangle, RotateCw } from 'lucide-react';
import { ApiError } from '@/api/client';
import { Button } from './Button';

export interface ErrorBannerProps {
  error: ApiError | Error | string | null | undefined;
  onRetry?: () => void;
  className?: string;
}

export const ErrorBanner: React.FC<ErrorBannerProps> = ({ error, onRetry, className = '' }) => {
  if (!error) return null;

  const isApi = error instanceof ApiError;
  const code = isApi ? error.code : undefined;
  const message =
    typeof error === 'string'
      ? error
      : error.message || 'Something went wrong. Please try again.';

  const showRetry = Boolean(onRetry) || code === 'AI_TIMEOUT';

  return (
    <div
      role="alert"
      className={`rounded-xl border border-rose-200 dark:border-rose-900/70 bg-rose-50 dark:bg-rose-950/50 p-4 text-rose-900 dark:text-rose-200 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 ${className}`}
    >
      <div className="flex items-start gap-3">
        <AlertTriangle className="h-5 w-5 text-rose-600 dark:text-rose-400 shrink-0 mt-0.5" aria-hidden="true" />
        <div className="space-y-0.5">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-sm font-semibold">Request failed</span>
            {code && (
              <span className="font-mono text-[11px] px-1.5 py-0.5 rounded bg-rose-100 dark:bg-rose-900/60 text-rose-800 dark:text-rose-200 border border-rose-200 dark:border-rose-800">
                {code}
              </span>
            )}
          </div>
          <p className="text-sm text-rose-800 dark:text-rose-300">{message}</p>
        </div>
      </div>

      {showRetry && onRetry && (
        <Button
          variant="secondary"
          size="sm"
          onClick={onRetry}
          leftIcon={<RotateCw className="h-3.5 w-3.5" />}
          className="shrink-0 self-start sm:self-center"
        >
          Try again
        </Button>
      )}
    </div>
  );
};
