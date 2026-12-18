import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  Printer,
  ShieldAlert,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import type { Citation, QueryResponse } from '@/types/api';
import { formatSectionId } from '@/lib/sections';
import { Badge, Button, Card, Disclaimer } from '@/components';

interface AnswerPanelProps {
  data: QueryResponse;
}

function displayId(citation: Citation): string {
  return citation.type === 'section' ? formatSectionId(citation.id) : citation.id;
}

function getCitationHref(citation: Citation): string {
  return citation.type === 'section'
    ? `/sections/${encodeURIComponent(citation.id)}`
    : `/cases/${encodeURIComponent(citation.id)}`;
}

export const AnswerPanel: React.FC<AnswerPanelProps> = ({ data }) => {
  const { t } = useTranslation();
  const [copied, setCopied] = useState(false);

  const citationMap = new Map<string, Citation>();
  for (const c of data.citations) {
    citationMap.set(c.ref, c);
  }

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(data.answer);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard may be unavailable
    }
  };

  const parts = data.answer.split(/(\[[SC]\d+\])/g);

  return (
    <Card padding="lg" className="space-y-5 print-break-avoid">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 dark:border-slate-800 pb-3">
        <div className="flex items-center gap-2 flex-wrap">
          <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">
            {t('results.answer.title')}
          </h2>
          <Badge variant={data.route === 'lookup' ? 'brass' : 'brand'}>
            {data.route === 'lookup' ? t('common.quickLookup') : t('common.research')}
          </Badge>
        </div>

        <div className="no-print flex items-center gap-2">
          <span className="inline-flex items-center gap-1 text-xs text-slate-500 dark:text-slate-400 font-mono mr-1">
            <Clock className="h-3.5 w-3.5" aria-hidden="true" />
            {(data.latency_ms / 1000).toFixed(2)}s
          </span>
          <Button
            variant="secondary"
            size="sm"
            onClick={handleCopy}
            leftIcon={
              copied ? (
                <Check className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
              ) : (
                <Copy className="h-3.5 w-3.5" />
              )
            }
          >
            {copied ? t('results.answer.copied') : t('results.answer.copy')}
          </Button>
          <Button
            variant="secondary"
            size="sm"
            onClick={() => window.print()}
            leftIcon={<Printer className="h-3.5 w-3.5" />}
          >
            {t('results.answer.print')}
          </Button>
        </div>
      </div>

      {/* Warnings Banner */}
      {data.warnings.length > 0 && (
        <div
          role="status"
          className="rounded-xl border border-amber-200 dark:border-amber-800/70 bg-amber-50 dark:bg-amber-950/40 p-3.5 text-amber-900 dark:text-amber-200 space-y-1"
        >
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-amber-800 dark:text-amber-300">
            <AlertTriangle className="h-4 w-4 text-amber-600 dark:text-amber-400 shrink-0" aria-hidden="true" />
            <span>{t('results.answer.warnings')}</span>
          </div>
          <ul className="list-disc list-inside text-xs sm:text-sm space-y-0.5 text-amber-900 dark:text-amber-200">
            {data.warnings.map((w, idx) => (
              <li key={idx}>{w}</li>
            ))}
          </ul>
        </div>
      )}

      {/* Answer Body */}
      <div className="text-slate-800 dark:text-slate-200 text-sm sm:text-base leading-relaxed font-serif">
        {parts.map((part, idx) => {
          const match = part.match(/^\[([SC]\d+)\]$/);
          if (!match) {
            return <React.Fragment key={idx}>{part}</React.Fragment>;
          }

          const refKey = match[1];
          const citation = citationMap.get(refKey);
          if (!citation) {
            return (
              <span
                key={idx}
                className="inline-flex items-center gap-0.5 mx-0.5 px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 text-xs font-mono align-baseline"
                title={t('results.answer.unmapped')}
              >
                [{refKey}]
              </span>
            );
          }

          if (!citation.verified) {
            return (
              <Link
                key={idx}
                to={getCitationHref(citation)}
                title={t('results.answer.unverified', { title: citation.title, id: displayId(citation) })}
                className="inline-flex items-center gap-1 mx-0.5 px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 border border-amber-300 dark:border-amber-700 text-slate-500 dark:text-slate-400 text-xs font-mono hover:bg-amber-50 dark:hover:bg-amber-950/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500"
              >
                <ShieldAlert className="h-3 w-3 text-amber-600 dark:text-amber-400" aria-hidden="true" />
                <span>[{refKey}]</span>
              </Link>
            );
          }

          return (
            <Link
              key={idx}
              to={getCitationHref(citation)}
              title={`${citation.title} (${displayId(citation)})`}
              className="inline-flex items-center gap-0.5 mx-0.5 px-1.5 py-0.5 rounded bg-brand-50 dark:bg-brand-900/50 border border-brand-200 dark:border-brand-700 text-brand-800 dark:text-brand-200 text-xs font-mono font-semibold hover:bg-brand-100 dark:hover:bg-brand-800/70 hover:border-brand-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500"
            >
              <span>[{refKey}]</span>
            </Link>
          );
        })}
      </div>

      {/* Citations Legend */}
      {data.citations.length > 0 && (
        <div className="border-t border-slate-100 dark:border-slate-800 pt-4 space-y-2">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            {t('results.answer.authorities')}
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {data.citations.map((c) => (
              <Link
                key={`${c.ref}-${c.id}`}
                to={getCitationHref(c)}
                className={`flex items-start gap-2.5 p-2.5 rounded-lg border text-xs transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 ${
                  c.verified
                    ? 'border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800/50 hover:border-brand-300 dark:hover:border-brand-600 hover:bg-brand-50/40 dark:hover:bg-brand-900/20'
                    : 'border-amber-200 dark:border-amber-800/70 bg-slate-50 dark:bg-slate-800/30 text-slate-500 dark:text-slate-400 opacity-85 hover:bg-amber-50/50 dark:hover:bg-amber-950/30'
                }`}
              >
                <span className="font-mono font-semibold text-brand-800 dark:text-brand-300 shrink-0">
                  [{c.ref}]
                </span>
                <div className="min-w-0 flex-1">
                  <p className="font-medium text-slate-900 dark:text-slate-100 truncate">{c.title}</p>
                  <p className="font-mono text-[11px] text-slate-500 dark:text-slate-400">{displayId(c)}</p>
                </div>
                {c.verified ? (
                  <CheckCircle2
                    className="h-4 w-4 text-emerald-600 dark:text-emerald-400 shrink-0"
                    aria-label={t('results.answer.verified')}
                  />
                ) : (
                  <ShieldAlert
                    className="h-4 w-4 text-amber-600 dark:text-amber-400 shrink-0"
                    aria-label={t('results.answer.notVerified')}
                  />
                )}
              </Link>
            ))}
          </div>
        </div>
      )}

      <Disclaimer dataAsOf={data.data_as_of} />
    </Card>
  );
};
