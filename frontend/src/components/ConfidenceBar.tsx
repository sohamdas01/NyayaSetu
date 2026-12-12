import React from 'react';

export interface ConfidenceBarProps {
  score: number;
  muted?: boolean;
  showLabel?: boolean;
}

export const ConfidenceBar: React.FC<ConfidenceBarProps> = ({
  score,
  muted = false,
  showLabel = true,
}) => {
  const clamped = Math.max(0, Math.min(1, score));
  const pct = Math.round(clamped * 100);

  const barColor = muted
    ? 'bg-slate-400 dark:bg-slate-500'
    : pct >= 75
      ? 'bg-emerald-600 dark:bg-emerald-500'
      : pct >= 45
        ? 'bg-brand-600 dark:bg-brand-400'
        : 'bg-amber-500';

  return (
    <div className="flex items-center gap-2 w-full">
      <div
        className="flex-1 h-2 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden"
        role="progressbar"
        aria-valuenow={pct}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label={`Confidence score ${pct}%`}
      >
        <div
          className={`h-full rounded-full transition-all duration-300 ${barColor}`}
          style={{ width: `${pct}%` }}
        />
      </div>
      {showLabel && (
        <span className="text-xs font-mono font-medium text-slate-600 dark:text-slate-400 w-9 text-right tabular-nums">
          {pct}%
        </span>
      )}
    </div>
  );
};
