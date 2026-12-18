import React from 'react';
import { AlertTriangle, RotateCw } from 'lucide-react';
import { ApiError, isConnectionError, SERVICE_UNAVAILABLE_MESSAGE } from '@/api/client';
import { Button } from './Button';

export interface ErrorBannerProps {
  error: ApiError | Error | string | null | undefined;
  onRetry?: () => void;
  /** Heading above the message, e.g. "Invalid file" for client-side file checks. */
  title?: string;
  className?: string;
}

export const ErrorBanner: React.FC<ErrorBannerProps> = ({
  error,
  onRetry,
  title,
  className = '',
}) => {
  if (!error) return null;

  const connection = isConnectionError(error);
  // Raw error codes help while developing but mean nothing to users.
  const code = import.meta.env.DEV && error instanceof ApiError ? error.code : undefined;
  const message = connection
    ? SERVICE_UNAVAILABLE_MESSAGE
    : typeof error === 'string'
      ? error
      : error.message || 'Something went wrong. Please try again.';
  const heading = connection ? undefined : title;

  return (
    <div
      role="alert"
      className={`rounded-xl border border-rose-200 dark:border-rose-900/70 bg-rose-50 dark:bg-rose-950/50 p-4 text-rose-900 dark:text-rose-200 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 ${className}`}
    >
      <div className="flex items-start gap-3">
        <AlertTriangle className="h-5 w-5 text-rose-600 dark:text-rose-400 shrink-0 mt-0.5" aria-hidden="true" />
        <div className="space-y-0.5">
          {(heading || code) && (
            <div className="flex items-center gap-2 flex-wrap">
              {heading && <span className="text-sm font-semibold">{heading}</span>}
              {code && (
                <span className="font-mono text-[11px] px-1.5 py-0.5 rounded bg-rose-100 dark:bg-rose-900/60 text-rose-800 dark:text-rose-200 border border-rose-200 dark:border-rose-800">
                  {code}
                </span>
              )}
            </div>
          )}
          <p className="text-sm text-rose-800 dark:text-rose-300">{message}</p>
        </div>
      </div>

      {onRetry && (
        <Button
          variant="secondary"
          size="sm"
          onClick={onRetry}
          leftIcon={<RotateCw className="h-3.5 w-3.5" />}
          className="shrink-0 self-start sm:self-center"
        >
          Retry
        </Button>
      )}
    </div>
  );
};
