import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeftRight,
  ArrowRight,
  BarChart3,
  BookOpen,
  CheckCircle2,
  Cpu,
  FileSearch,
  History,
  Mic,
  Scale,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { Badge, Button, Card, Disclaimer } from '@/components';

const QUICK_SECTIONS = [
  { id: 'IPC-302', label: 'IPC 302 ↔ BNS 103(1)' },
  { id: 'IPC-420', label: 'IPC 420 ↔ BNS 318(4)' },
  { id: 'CrPC-41', label: 'CrPC 41 ↔ BNSS 35' },
  { id: 'Constitution-21', label: 'Article 21' },
];

const LIVE_BRIDGE_PRESETS = [
  {
    id: 'IPC-302',
    oldCode: 'IPC 302',
    newCode: 'BNS 103(1)',
    title: 'Punishment for murder',
    note: 'Same offence; renumbered under Bharatiya Nyaya Sanhita, 2023',
  },
  {
    id: 'IPC-420',
    oldCode: 'IPC 420',
    newCode: 'BNS 318(4)',
    title: 'Cheating & dishonestly inducing delivery of property',
    note: 'Consolidated into Section 318(4) of BNS',
  },
  {
    id: 'CrPC-41',
    oldCode: 'CrPC 41',
    newCode: 'BNSS 35',
    title: 'When police may arrest without warrant',
    note: 'Adds safeguards for senior citizens & infirm persons',
  },
  {
    id: 'IEA-27',
    oldCode: 'IEA 27',
    newCode: 'BSA 23',
    title: 'Information received from accused in custody',
    note: 'Consolidates IEA Sections 25, 26, and 27',
  },
];

export const HomePage: React.FC = () => {
  const { user } = useAuth();
  const [selectedPresetIdx, setSelectedPresetIdx] = useState(0);
  const activePreset = LIVE_BRIDGE_PRESETS[selectedPresetIdx];

  return (
    <div className="space-y-10">
      {/* Hero with Interactive IPC <-> BNS Live Bridge */}
      <section className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-brand-950 via-brand-900 to-brand-800 text-white p-6 sm:p-10 shadow-xl border border-brand-800/70">
        <div
          className="pointer-events-none absolute -top-24 right-10 h-72 w-72 rounded-full bg-brass-500/15 blur-3xl"
          aria-hidden="true"
        />
        <div
          className="pointer-events-none absolute -bottom-24 left-0 h-64 w-64 rounded-full bg-brand-400/20 blur-3xl"
          aria-hidden="true"
        />

        <div className="relative grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-7 space-y-5">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="brass" className="bg-brass-500/20 text-brass-100 border-brass-400/30">
                Supreme Court Research · IPC ↔ BNS Transition
              </Badge>
              {user && (
                <span className="text-xs text-emerald-300 font-medium inline-flex items-center gap-1">
                  <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                  Signed in as {user.name}
                </span>
              )}
            </div>

            <h1 className="text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight leading-tight">
              Bridge Indian case facts to verified Supreme Court precedents.
            </h1>
            <p className="text-sm sm:text-lg text-slate-200 max-w-2xl">
              NyayaSetu combines hybrid precedent retrieval, statutory violation prediction, and
              side-by-side IPC↔BNS mapping in one verified workspace.
            </p>

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 pt-1">
              {user ? (
                <>
                  <Link to="/search">
                    <Button
                      size="lg"
                      className="w-full sm:w-auto bg-brass-500 hover:bg-brass-400 text-brand-950 font-semibold shadow-glow"
                      rightIcon={<ArrowRight className="h-4 w-4" />}
                    >
                      Start research
                    </Button>
                  </Link>
                  <Link to="/sections">
                    <Button
                      variant="secondary"
                      size="lg"
                      className="w-full sm:w-auto bg-white/10 text-white border-white/20 hover:bg-white/20 dark:bg-white/10 dark:text-white dark:border-white/20 dark:hover:bg-white/20"
                      leftIcon={<ArrowLeftRight className="h-4 w-4" />}
                    >
                      Open IPC↔BNS Converter
                    </Button>
                  </Link>
                  <Link to="/stats">
                    <Button
                      variant="ghost"
                      size="lg"
                      className="w-full sm:w-auto text-slate-200 hover:text-white hover:bg-white/10 dark:text-slate-200 dark:hover:bg-white/10"
                      leftIcon={<BarChart3 className="h-4 w-4" />}
                    >
                      Statistics
                    </Button>
                  </Link>
                </>
              ) : (
                <>
                  <Link to="/signin">
                    <Button
                      size="lg"
                      className="w-full sm:w-auto bg-brass-500 hover:bg-brass-400 text-brand-950 font-semibold shadow-glow"
                      rightIcon={<ArrowRight className="h-4 w-4" />}
                    >
                      Sign In to Start Research
                    </Button>
                  </Link>
                  <Link to="/signup">
                    <Button
                      variant="secondary"
                      size="lg"
                      className="w-full sm:w-auto bg-white/10 text-white border-white/20 hover:bg-white/20 dark:bg-white/10 dark:text-white dark:border-white/20 dark:hover:bg-white/20"
                    >
                      Create Free Account
                    </Button>
                  </Link>
                </>
              )}
            </div>
          </div>

          {/* Interactive Live Statutory Bridge Widget */}
          <div className="lg:col-span-5">
            <div className="rounded-2xl border border-white/15 bg-slate-950/55 backdrop-blur-md p-5 space-y-4 shadow-2xl">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-wider text-brass-300 flex items-center gap-1.5">
                  <ArrowLeftRight className="h-3.5 w-3.5" aria-hidden="true" />
                  Live Statutory Bridge
                </span>
                <span className="text-[11px] font-mono text-slate-400">Interactive Preview</span>
              </div>

              <div className="flex flex-wrap gap-1.5">
                {LIVE_BRIDGE_PRESETS.map((preset, idx) => (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => setSelectedPresetIdx(idx)}
                    className={`px-2.5 py-1 rounded-lg text-xs font-mono transition-colors ${
                      idx === selectedPresetIdx
                        ? 'bg-brass-500 text-brand-950 font-bold'
                        : 'bg-white/10 text-slate-200 hover:bg-white/20'
                    }`}
                  >
                    {preset.oldCode}
                  </button>
                ))}
              </div>

              <div className="rounded-xl bg-white/5 border border-white/10 p-4 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div className="px-2.5 py-1 rounded-lg bg-amber-500/15 border border-amber-400/30">
                    <p className="text-[10px] uppercase text-amber-300">Repealed</p>
                    <p className="font-mono font-bold text-sm text-white">{activePreset.oldCode}</p>
                  </div>
                  <ArrowRight className="h-5 w-5 text-brass-400 shrink-0" aria-hidden="true" />
                  <div className="px-2.5 py-1 rounded-lg bg-emerald-500/15 border border-emerald-400/30 text-right">
                    <p className="text-[10px] uppercase text-emerald-300">In Force</p>
                    <p className="font-mono font-bold text-sm text-white">{activePreset.newCode}</p>
                  </div>
                </div>

                <div>
                  <p className="text-sm font-semibold text-white">{activePreset.title}</p>
                  <p className="text-xs text-slate-300 mt-1">{activePreset.note}</p>
                </div>

                <Link
                  to={`/sections/${encodeURIComponent(activePreset.id)}`}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-brass-300 hover:text-brass-200"
                >
                  <span>Compare full text side by side</span>
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 3-Step Pipeline Visual Strip */}
      <section className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="flex items-start gap-3 p-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
          <div className="h-9 w-9 rounded-lg bg-brand-50 dark:bg-brand-900/50 text-brand-700 dark:text-brand-300 flex items-center justify-center shrink-0">
            <Mic className="h-4 w-4" aria-hidden="true" />
          </div>
          <div>
            <p className="text-xs font-mono text-brass-600 dark:text-brass-400 font-semibold">
              01 · MULTIMODAL INTAKE
            </p>
            <p className="text-sm font-bold text-slate-900 dark:text-slate-100 mt-0.5">
              Text, PDF/DOCX, or Voice
            </p>
            <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
              Describe facts directly, upload an FIR, or dictate up to 2 minutes in English.
            </p>
          </div>
        </div>

        <div className="flex items-start gap-3 p-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
          <div className="h-9 w-9 rounded-lg bg-brass-50 dark:bg-brass-700/20 text-brass-700 dark:text-brass-300 flex items-center justify-center shrink-0">
            <Cpu className="h-4 w-4" aria-hidden="true" />
          </div>
          <div>
            <p className="text-xs font-mono text-brass-600 dark:text-brass-400 font-semibold">
              02 · DUAL AI ENGINE
            </p>
            <p className="text-sm font-bold text-slate-900 dark:text-slate-100 mt-0.5">
              BGE-M3 + InLegalBERT
            </p>
            <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
              Hybrid RRF search finds precedents while the ensemble scores applicable IPC/BNS sections.
            </p>
          </div>
        </div>

        <div className="flex items-start gap-3 p-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
          <div className="h-9 w-9 rounded-lg bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-400 flex items-center justify-center shrink-0">
            <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
          </div>
          <div>
            <p className="text-xs font-mono text-brass-600 dark:text-brass-400 font-semibold">
              03 · CITATION GUARD
            </p>
            <p className="text-sm font-bold text-slate-900 dark:text-slate-100 mt-0.5">
              Every Citation Verified
            </p>
            <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
              Every [C1] case and [S1] statute is checked against real records before display.
            </p>
          </div>
        </div>
      </section>

      {/* Three Feature Tiles */}
      <section className="space-y-4">
        <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">Core Capabilities</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          <Card interactive padding="lg" className="flex flex-col justify-between space-y-4">
            <div className="space-y-2.5">
              <div className="h-10 w-10 rounded-xl bg-brand-50 dark:bg-brand-900/50 text-brand-700 dark:text-brand-300 flex items-center justify-center">
                <FileSearch className="h-5 w-5" aria-hidden="true" />
              </div>
              <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">Similar Cases</h3>
              <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                Search 2,533 Supreme Court judgments using hybrid semantic (BGE-M3) and keyword
                (BM25) retrieval fused via Reciprocal Rank Fusion.
              </p>
            </div>
            <Link
              to="/search"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-brand-700 dark:text-brand-300 hover:text-brand-900 dark:hover:text-brand-200"
            >
              <span>Search judgments</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </Card>

          <Card interactive padding="lg" className="flex flex-col justify-between space-y-4">
            <div className="space-y-2.5">
              <div className="h-10 w-10 rounded-xl bg-brass-50 dark:bg-brass-700/20 text-brass-700 dark:text-brass-300 flex items-center justify-center">
                <ShieldCheck className="h-5 w-5" aria-hidden="true" />
              </div>
              <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
                Possible Violations
              </h3>
              <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                Predict likely IPC sections directly from case facts, FIRs, or voice dictation
                using our InLegalBERT + TF-IDF ensemble with verified citations.
              </p>
            </div>
            <Link
              to="/search"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-brand-700 dark:text-brand-300 hover:text-brand-900 dark:hover:text-brand-200"
            >
              <span>Analyze facts</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </Card>

          <Card interactive padding="lg" className="flex flex-col justify-between space-y-4">
            <div className="space-y-2.5">
              <div className="h-10 w-10 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-400 flex items-center justify-center">
                <Scale className="h-5 w-5" aria-hidden="true" />
              </div>
              <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
                IPC↔BNS Converter
              </h3>
              <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                Compare repealed IPC, CrPC, and IEA provisions side by side against BNS, BNSS, and
                BSA equivalents, and find cases citing either code.
              </p>
            </div>
            <Link
              to="/sections"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-brand-700 dark:text-brand-300 hover:text-brand-900 dark:hover:text-brand-200"
            >
              <span>Explore converter</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </Card>
        </div>
      </section>

      {/* Quick Jump & Secondary Tools */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <Card padding="md" className="lg:col-span-7 space-y-3">
          <div className="flex items-center gap-2">
            <BookOpen className="h-4 w-4 text-brand-700 dark:text-brand-300" aria-hidden="true" />
            <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">
              Quick Statutory Lookups
            </h2>
          </div>
          <div className="flex flex-wrap gap-2">
            {QUICK_SECTIONS.map((item) => (
              <Link
                key={item.id}
                to={`/sections/${encodeURIComponent(item.id)}`}
                className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 hover:bg-brand-50 dark:hover:bg-brand-900/40 hover:border-brand-200 dark:hover:border-brand-600 text-xs font-mono font-medium text-slate-800 dark:text-slate-200 transition-colors"
              >
                {item.label}
              </Link>
            ))}
          </div>
        </Card>

        <Card padding="md" className="lg:col-span-5 flex flex-col justify-between gap-3">
          <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">
            Explore Analytics &amp; Past Work
          </h2>
          <div className="flex flex-wrap gap-2">
            <Link to="/stats">
              <Button variant="secondary" size="sm" leftIcon={<BarChart3 className="h-3.5 w-3.5" />}>
                Judgment Statistics
              </Button>
            </Link>
            <Link to="/history">
              <Button variant="secondary" size="sm" leftIcon={<History className="h-3.5 w-3.5" />}>
                Query History
              </Button>
            </Link>
          </div>
        </Card>
      </section>

      <Disclaimer />
    </div>
  );
};
