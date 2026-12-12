import React, { useEffect, useState } from 'react';
import { Loader2 } from 'lucide-react';
import { CardSkeleton, Skeleton } from '@/components';

const STEPS = [
  'Searching 2,533 Supreme Court judgments…',
  'Predicting applicable IPC & BNS sections…',
  'Writing a cited answer and verifying references…',
];

export const ResearchLoadingState: React.FC = () => {
  const [stepIdx, setStepIdx] = useState(0);

  useEffect(() => {
    const id = window.setInterval(() => {
      setStepIdx((prev) => (prev + 1) % STEPS.length);
    }, 2500);
    return () => window.clearInterval(id);
  }, []);

  return (
    <div className="space-y-6" aria-live="polite" aria-busy="true">
      <div className="rounded-xl border border-brand-200 dark:border-brand-800 bg-brand-50 dark:bg-brand-950/60 p-4 flex items-center gap-3">
        <Loader2 className="h-5 w-5 text-brand-700 dark:text-brand-300 animate-spin shrink-0" aria-hidden="true" />
        <div className="space-y-0.5">
          <p className="text-sm font-semibold text-brand-900 dark:text-brand-100">{STEPS[stepIdx]}</p>
          <p className="text-xs text-brand-700 dark:text-brand-300">
            Full research queries typically complete within 10 seconds.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4">
          <Skeleton className="h-6 w-48" />
          <Skeleton className="h-4 w-full" />
          <Skeleton className="h-4 w-full" />
          <Skeleton className="h-4 w-5/6" />
          <Skeleton className="h-4 w-3/4" />
        </div>
        <div className="lg:col-span-5 space-y-4">
          <CardSkeleton />
          <CardSkeleton />
        </div>
      </div>
    </div>
  );
};
