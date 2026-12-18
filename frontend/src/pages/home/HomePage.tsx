import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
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
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { Badge, Button, Card } from '@/components';
import { formatSectionId } from '@/lib/sections';

const QUICK_SECTIONS: Array<{ id: string; to?: string }> = [
  { id: 'IPC-302', to: 'BNS-103(1)' },
  { id: 'IPC-420', to: 'BNS-318(4)' },
  { id: 'CrPC-41', to: 'BNSS-35' },
  { id: 'Constitution-21' },
];

const LIVE_BRIDGE_PRESETS = [
  { key: 'ipc302', id: 'IPC-302', newId: 'BNS-103(1)' },
  { key: 'ipc420', id: 'IPC-420', newId: 'BNS-318(4)' },
  { key: 'crpc41', id: 'CrPC-41', newId: 'BNSS-35' },
  { key: 'iea27', id: 'IEA-27', newId: 'BSA-23' },
] as const;

export const HomePage: React.FC = () => {
  const { t } = useTranslation();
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
                {t('home.badge')}
              </Badge>
            </div>

            <h1 className="text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight leading-tight">
              {t('home.heroTitle')}
            </h1>
            <p className="text-sm sm:text-lg text-slate-200 max-w-2xl">{t('home.heroText')}</p>

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 pt-1">
              {user ? (
                <>
                  <Link to="/search">
                    <Button
                      size="lg"
                      className="w-full sm:w-auto bg-brass-500 hover:bg-brass-400 text-brand-950 font-semibold shadow-glow"
                      rightIcon={<ArrowRight className="h-4 w-4" />}
                    >
                      {t('home.startResearch')}
                    </Button>
                  </Link>
                  <Link to="/sections">
                    <Button
                      variant="secondary"
                      size="lg"
                      className="w-full sm:w-auto bg-white/10 text-white border-white/20 hover:bg-white/20 dark:bg-white/10 dark:text-white dark:border-white/20 dark:hover:bg-white/20"
                      leftIcon={<ArrowLeftRight className="h-4 w-4" />}
                    >
                      {t('home.openConverter')}
                    </Button>
                  </Link>
                  <Link to="/stats">
                    <Button
                      variant="ghost"
                      size="lg"
                      className="w-full sm:w-auto text-slate-200 hover:text-white hover:bg-white/10 dark:text-slate-200 dark:hover:bg-white/10"
                      leftIcon={<BarChart3 className="h-4 w-4" />}
                    >
                      {t('home.statistics')}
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
                      {t('home.signInToStart')}
                    </Button>
                  </Link>
                  <Link to="/signup">
                    <Button
                      variant="secondary"
                      size="lg"
                      className="w-full sm:w-auto bg-white/10 text-white border-white/20 hover:bg-white/20 dark:bg-white/10 dark:text-white dark:border-white/20 dark:hover:bg-white/20"
                    >
                      {t('home.createAccount')}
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
                  {t('home.bridge.title')}
                </span>
                <span className="text-[11px] font-mono text-slate-400">{t('home.bridge.preview')}</span>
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
                    {formatSectionId(preset.id)}
                  </button>
                ))}
              </div>

              <div className="rounded-xl bg-white/5 border border-white/10 p-4 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div className="px-2.5 py-1 rounded-lg bg-amber-500/15 border border-amber-400/30">
                    <p className="text-[10px] uppercase text-amber-300">{t('home.bridge.repealed')}</p>
                    <p className="font-mono font-bold text-sm text-white">{formatSectionId(activePreset.id)}</p>
                  </div>
                  <ArrowRight className="h-5 w-5 text-brass-400 shrink-0" aria-hidden="true" />
                  <div className="px-2.5 py-1 rounded-lg bg-emerald-500/15 border border-emerald-400/30 text-right">
                    <p className="text-[10px] uppercase text-emerald-300">{t('home.bridge.inForce')}</p>
                    <p className="font-mono font-bold text-sm text-white">{formatSectionId(activePreset.newId)}</p>
                  </div>
                </div>

                <div>
                  <p className="text-sm font-semibold text-white">
                    {t(`home.bridge.presets.${activePreset.key}.title`)}
                  </p>
                  <p className="text-xs text-slate-300 mt-1">
                    {t(`home.bridge.presets.${activePreset.key}.note`)}
                  </p>
                </div>

                <Link
                  to={`/sections/${encodeURIComponent(activePreset.id)}`}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-brass-300 hover:text-brass-200"
                >
                  <span>{t('home.bridge.compare')}</span>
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
              {t('home.steps.intake.tag')}
            </p>
            <p className="text-sm font-bold text-slate-900 dark:text-slate-100 mt-0.5">
              {t('home.steps.intake.title')}
            </p>
            <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
              {t('home.steps.intake.text')}
            </p>
          </div>
        </div>

        <div className="flex items-start gap-3 p-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
          <div className="h-9 w-9 rounded-lg bg-brass-50 dark:bg-brass-700/20 text-brass-700 dark:text-brass-300 flex items-center justify-center shrink-0">
            <Cpu className="h-4 w-4" aria-hidden="true" />
          </div>
          <div>
            <p className="text-xs font-mono text-brass-600 dark:text-brass-400 font-semibold">
              {t('home.steps.engine.tag')}
            </p>
            <p className="text-sm font-bold text-slate-900 dark:text-slate-100 mt-0.5">
              {t('home.steps.engine.title')}
            </p>
            <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
              {t('home.steps.engine.text')}
            </p>
          </div>
        </div>

        <div className="flex items-start gap-3 p-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
          <div className="h-9 w-9 rounded-lg bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-400 flex items-center justify-center shrink-0">
            <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
          </div>
          <div>
            <p className="text-xs font-mono text-brass-600 dark:text-brass-400 font-semibold">
              {t('home.steps.citations.tag')}
            </p>
            <p className="text-sm font-bold text-slate-900 dark:text-slate-100 mt-0.5">
              {t('home.steps.citations.title')}
            </p>
            <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
              {t('home.steps.citations.text')}
            </p>
          </div>
        </div>
      </section>

      {/* Three Feature Tiles */}
      <section className="space-y-4">
        <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">
          {t('home.capabilitiesTitle')}
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          <Card interactive padding="lg" className="flex flex-col justify-between space-y-4">
            <div className="space-y-2.5">
              <div className="h-10 w-10 rounded-xl bg-brand-50 dark:bg-brand-900/50 text-brand-700 dark:text-brand-300 flex items-center justify-center">
                <FileSearch className="h-5 w-5" aria-hidden="true" />
              </div>
              <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
                {t('home.features.cases.title')}
              </h3>
              <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                {t('home.features.cases.text')}
              </p>
            </div>
            <Link
              to="/search"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-brand-700 dark:text-brand-300 hover:text-brand-900 dark:hover:text-brand-200"
            >
              <span>{t('home.features.cases.link')}</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </Card>

          <Card interactive padding="lg" className="flex flex-col justify-between space-y-4">
            <div className="space-y-2.5">
              <div className="h-10 w-10 rounded-xl bg-brass-50 dark:bg-brass-700/20 text-brass-700 dark:text-brass-300 flex items-center justify-center">
                <ShieldCheck className="h-5 w-5" aria-hidden="true" />
              </div>
              <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
                {t('home.features.sections.title')}
              </h3>
              <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                {t('home.features.sections.text')}
              </p>
            </div>
            <Link
              to="/search"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-brand-700 dark:text-brand-300 hover:text-brand-900 dark:hover:text-brand-200"
            >
              <span>{t('home.features.sections.link')}</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </Card>

          <Card interactive padding="lg" className="flex flex-col justify-between space-y-4">
            <div className="space-y-2.5">
              <div className="h-10 w-10 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-400 flex items-center justify-center">
                <Scale className="h-5 w-5" aria-hidden="true" />
              </div>
              <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
                {t('home.features.converter.title')}
              </h3>
              <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                {t('home.features.converter.text')}
              </p>
            </div>
            <Link
              to="/sections"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-brand-700 dark:text-brand-300 hover:text-brand-900 dark:hover:text-brand-200"
            >
              <span>{t('home.features.converter.link')}</span>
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
              {t('home.quickLookups')}
            </h2>
          </div>
          <div className="flex flex-wrap gap-2">
            {QUICK_SECTIONS.map((item) => (
              <Link
                key={item.id}
                to={`/sections/${encodeURIComponent(item.id)}`}
                className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 hover:bg-brand-50 dark:hover:bg-brand-900/40 hover:border-brand-200 dark:hover:border-brand-600 text-xs font-mono font-medium text-slate-800 dark:text-slate-200 transition-colors"
              >
                {item.to
                  ? `${formatSectionId(item.id)} ↔ ${formatSectionId(item.to)}`
                  : formatSectionId(item.id)}
              </Link>
            ))}
          </div>
        </Card>

        <Card padding="md" className="lg:col-span-5 flex flex-col justify-between gap-3">
          <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">
            {t('home.exploreTitle')}
          </h2>
          <div className="flex flex-wrap gap-2">
            <Link to="/stats">
              <Button variant="secondary" size="sm" leftIcon={<BarChart3 className="h-3.5 w-3.5" />}>
                {t('home.statsLink')}
              </Button>
            </Link>
            <Link to="/history">
              <Button variant="secondary" size="sm" leftIcon={<History className="h-3.5 w-3.5" />}>
                {t('home.historyLink')}
              </Button>
            </Link>
          </div>
        </Card>
      </section>

    </div>
  );
};
