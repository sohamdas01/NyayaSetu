import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { CheckCircle2, Database, Gauge, Layers, Loader2, XCircle } from 'lucide-react';
import { getHealth, USE_MOCKS } from '@/api/client';
import { Badge, Card, PageHeader } from '@/components';
import { formatDate } from '@/lib/format';

interface EvalResult {
  task: string;
  metric: string;
  value: string;
  comparison?: string;
  detail?: string;
}

/** Offline evaluation results of the fine-tuned models. */
const EVAL_RESULTS: EvalResult[] = [
  {
    task: 'Statute retrieval',
    metric: 'Accuracy@10',
    value: '63.0%',
    comparison: 'Base model 38.8%',
  },
  {
    task: 'Precedent retrieval',
    metric: 'Accuracy@10',
    value: '36.7%',
    comparison: 'Base model 24.0% · BM25 29.7%',
  },
  {
    task: 'Section prediction',
    metric: 'Top-3 accuracy',
    value: '84.5%',
    detail: 'Micro-F1 0.507 · Macro-F1 0.399',
  },
];

const DATASETS = [
  {
    name: 'Supreme Court Judgments Corpus',
    size: '2,533 PDFs (~76,000 chunks)',
    purpose: 'Hybrid dense (BGE-M3) + sparse (BM25) precedent retrieval & DuckDB analytics',
  },
  {
    name: 'Statutory Sections Index',
    size: '2,721 sections',
    purpose: 'IPC, BNS, CrPC, BNSS, IEA, BSA, and Constitution text & citation verification',
  },
  {
    name: 'IPC ↔ BNS Transition Mapping',
    size: 'Cross-code CSV map',
    purpose: 'Bidirectional statutory conversion and cross-code precedent retrieval',
  },
  {
    name: 'IL-PCSR & IL-TUR Benchmarks',
    size: 'Precedent + Statute identification',
    purpose: 'Fine-tuning and offline evaluation of retrieval and section prediction models',
  },
];

const MODELS = [
  {
    component: 'Precedent Retrieval Embeddings',
    model: 'sohamdas01/bge-m3-ilpcsr',
    architecture: 'Fine-tuned BGE-M3 (1024-d cosine) + Qdrant/BM25 RRF fusion',
    notes: 'Max 512 tokens; chunked 300–500 tokens with 50-token overlap',
  },
  {
    component: 'Statutory Violation Classifier',
    model: 'sohamdas01/inlegalbert-lsi-ipc',
    architecture: '0.7 × TF-IDF + 0.3 × InLegalBERT ensemble',
    notes: 'Head+tail tokenization (256+254 tokens) across first 1,500 words',
  },
  {
    component: 'Speech-to-Text',
    model: 'faster-whisper (small, int8, CPU)',
    architecture: 'Offline English transcription',
    notes: 'Supports .webm/.wav/.mp3/.m4a up to 2 minutes in memory',
  },
];

export const AboutPage: React.FC = () => {
  const {
    data: health,
    isPending,
    isSuccess,
  } = useQuery({
    queryKey: ['health'],
    queryFn: getHealth,
    retry: false,
  });

  // Green "OK" only when /api/health answered and reported ok; red otherwise.
  const apiOk = isSuccess && health?.status?.toLowerCase() === 'ok';

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      <PageHeader
        title="Accuracy, Datasets & Models"
        subtitle="Live API status, offline evaluation results, and the datasets and models behind NyayaSetu."
      />

      <Card padding="md" className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3" role="status" aria-live="polite">
          {isPending ? (
            <Loader2 className="h-5 w-5 text-slate-400 animate-spin shrink-0" aria-hidden="true" />
          ) : apiOk ? (
            <CheckCircle2 className="h-5 w-5 text-emerald-600 dark:text-emerald-400 shrink-0" aria-hidden="true" />
          ) : (
            <XCircle className="h-5 w-5 text-rose-600 dark:text-rose-400 shrink-0" aria-hidden="true" />
          )}
          <div>
            <p className="text-sm font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
              <span>API status:</span>
              {isPending ? (
                <span className="text-slate-500 dark:text-slate-400 font-medium">Checking…</span>
              ) : apiOk ? (
                <span className="text-emerald-700 dark:text-emerald-400">OK</span>
              ) : (
                <span className="text-rose-700 dark:text-rose-400">Unavailable</span>
              )}
            </p>
            <p className="text-xs text-slate-600 dark:text-slate-400">
              {apiOk && health
                ? `${health.judgments_indexed.toLocaleString('en-IN')} judgments indexed · data as of ${formatDate(health.data_as_of)}`
                : isPending
                  ? 'Contacting /api/health…'
                  : 'The service did not respond to /api/health.'}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          {apiOk && health && (
            <Badge variant={health.models_loaded ? 'success' : 'warning'}>
              {health.models_loaded ? 'Models loaded' : 'Models loading'}
            </Badge>
          )}
          {USE_MOCKS && <Badge variant="brass">Mock data</Badge>}
        </div>
      </Card>

      <section className="space-y-3" aria-labelledby="eval-heading">
        <div className="flex items-center gap-2">
          <Gauge className="h-4 w-4 text-brand-700 dark:text-brand-400" aria-hidden="true" />
          <h2 id="eval-heading" className="text-base font-bold text-slate-900 dark:text-slate-100">
            Evaluation results
          </h2>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {EVAL_RESULTS.map((r) => (
            <Card key={r.task} padding="md" className="space-y-1.5">
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                {r.task}
              </p>
              <p className="text-3xl font-bold tabular-nums text-brand-900 dark:text-brand-200">
                {r.value}
              </p>
              <p className="text-sm font-medium text-slate-800 dark:text-slate-200">{r.metric}</p>
              {r.comparison && (
                <p className="text-xs text-slate-600 dark:text-slate-400">{r.comparison}</p>
              )}
              {r.detail && (
                <p className="text-xs font-mono text-slate-600 dark:text-slate-400">{r.detail}</p>
              )}
            </Card>
          ))}
        </div>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          Measured offline on held-out benchmark data. Results on your own queries may differ.
        </p>
      </section>

      <Card padding="lg" className="space-y-4">
        <div className="flex items-center gap-2">
          <Database className="h-4 w-4 text-brand-700 dark:text-brand-400" aria-hidden="true" />
          <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
            Datasets &amp; Knowledge Base
          </h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs sm:text-sm border-collapse">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400">
                <th className="py-2.5 pr-4 font-semibold">Dataset</th>
                <th className="py-2.5 pr-4 font-semibold">Scale</th>
                <th className="py-2.5 font-semibold">Role in NyayaSetu</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {DATASETS.map((d) => (
                <tr key={d.name}>
                  <td className="py-3 pr-4 font-semibold text-slate-900 dark:text-slate-100">
                    {d.name}
                  </td>
                  <td className="py-3 pr-4 font-mono text-xs text-brand-800 dark:text-brand-300 whitespace-nowrap">
                    {d.size}
                  </td>
                  <td className="py-3 text-slate-600 dark:text-slate-400">{d.purpose}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      <Card padding="lg" className="space-y-4">
        <div className="flex items-center gap-2">
          <Layers className="h-4 w-4 text-brand-700 dark:text-brand-400" aria-hidden="true" />
          <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
            Models &amp; Retrieval Pipeline
          </h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs sm:text-sm border-collapse">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400">
                <th className="py-2.5 pr-4 font-semibold">Task</th>
                <th className="py-2.5 pr-4 font-semibold">Model / Artifact</th>
                <th className="py-2.5 pr-4 font-semibold">Architecture</th>
                <th className="py-2.5 font-semibold">Configuration</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {MODELS.map((m) => (
                <tr key={m.component}>
                  <td className="py-3 pr-4 font-semibold text-slate-900 dark:text-slate-100">
                    {m.component}
                  </td>
                  <td className="py-3 pr-4 font-mono text-xs text-brand-800 dark:text-brand-300">
                    {m.model}
                  </td>
                  <td className="py-3 pr-4 text-slate-700 dark:text-slate-300">{m.architecture}</td>
                  <td className="py-3 text-slate-600 dark:text-slate-400">{m.notes}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

    </div>
  );
};
