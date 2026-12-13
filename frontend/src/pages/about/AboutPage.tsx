import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { CheckCircle2, Database, Layers, Users } from 'lucide-react';
import { getHealth, USE_MOCKS } from '@/api/client';
import { Badge, Card, Disclaimer, PageHeader } from '@/components';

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
  const { data: health } = useQuery({
    queryKey: ['health'],
    queryFn: getHealth,
  });

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      <PageHeader
        title="System Accuracy, Datasets & Architecture"
        subtitle="Overview of the datasets, fine-tuned models, citation validation pipeline, and live index status."
      />

      <Card padding="md" className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <CheckCircle2 className="h-5 w-5 text-emerald-600 dark:text-emerald-400 shrink-0" aria-hidden="true" />
          <div>
            <p className="text-sm font-bold text-slate-900 dark:text-slate-100">
              API &amp; Index Status: {health?.status?.toUpperCase() || 'OK'}
            </p>
            <p className="text-xs text-slate-600 dark:text-slate-400">
              {health
                ? `${health.judgments_indexed.toLocaleString()} judgments indexed · Data as of ${health.data_as_of}`
                : 'Connecting to service…'}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Badge variant={health?.models_loaded ? 'success' : 'warning'}>
            {health?.models_loaded ? 'Models Loaded' : 'Warming Up'}
          </Badge>
          {USE_MOCKS && <Badge variant="brass">Contract Mock Mode</Badge>}
        </div>
      </Card>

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

      <Card padding="lg" className="space-y-3">
        <div className="flex items-center gap-2">
          <Users className="h-4 w-4 text-brand-700 dark:text-brand-400" aria-hidden="true" />
          <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
            Team Ownership (Playbook Architecture)
          </h2>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs sm:text-sm">
          <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700">
            <p className="font-bold text-slate-900 dark:text-slate-100">AI Track</p>
            <p className="text-slate-600 dark:text-slate-400 mt-0.5">
              Qdrant indexing, BGE-M3 + BM25, InLegalBERT LSI, LLM writer &amp; citation validator
            </p>
          </div>
          <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700">
            <p className="font-bold text-slate-900 dark:text-slate-100">Backend Track</p>
            <p className="text-slate-600 dark:text-slate-400 mt-0.5">
              FastAPI endpoints, PyMuPDF/DOCX, Whisper CPU, DuckDB stats &amp; SQLite history
            </p>
          </div>
          <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700">
            <p className="font-bold text-slate-900 dark:text-slate-100">Frontend A</p>
            <p className="text-slate-600 dark:text-slate-400 mt-0.5">
              App shell, API client, text/file/voice research flow, citation results &amp; print view
            </p>
          </div>
          <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700">
            <p className="font-bold text-slate-900 dark:text-slate-100">Frontend B</p>
            <p className="text-slate-600 dark:text-slate-400 mt-0.5">
              Design system, IPC↔BNS converter, case detail, Recharts stats, history &amp; accuracy
            </p>
          </div>
        </div>
      </Card>

      <Disclaimer dataAsOf={health?.data_as_of} />
    </div>
  );
};
