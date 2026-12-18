import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { AlertTriangle, FilterX } from 'lucide-react';
import { getStats, searchSections } from '@/api/client';
import { useTheme } from '@/context/ThemeContext';
import { Button, Card, EmptyState, PageHeader, RequestState, Skeleton } from '@/components';
import { OUTCOMES } from '@/lib/outcomes';
import { formatSectionId, parseSectionId } from '@/lib/sections';

const MIN_YEAR = 1950;
const MAX_YEAR = 2030;
const YEAR_MESSAGE = `Enter a year between ${MIN_YEAR} and ${MAX_YEAR}`;

function isValidYear(value: string): boolean {
  return /^\d{4}$/.test(value.trim()) && Number(value) >= MIN_YEAR && Number(value) <= MAX_YEAR;
}

/** Year from the URL, or the default when it is missing or out of range. */
function yearParam(value: string | null, fallback: number): number {
  return value && isValidYear(value) ? Number(value) : fallback;
}

interface YearInputProps {
  id: string;
  label: string;
  value: number;
  /** Also describe the "start after end" warning when it is shown. */
  rangeErrorId?: string;
  onCommit: (year: string) => void;
}

/** Keeps what the user types locally and only applies valid years to the filter. */
const YearInput: React.FC<YearInputProps> = ({ id, label, value, rangeErrorId, onCommit }) => {
  const [text, setText] = useState(String(value));
  useEffect(() => setText(String(value)), [value]);

  const invalid = !isValidYear(text);
  const errorId = `${id}-error`;
  const describedBy = [invalid ? errorId : null, rangeErrorId ?? null].filter(Boolean).join(' ');

  return (
    <div>
      <label htmlFor={id} className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
        {label}
      </label>
      <input
        id={id}
        type="number"
        inputMode="numeric"
        min={MIN_YEAR}
        max={MAX_YEAR}
        value={text}
        aria-invalid={invalid || Boolean(rangeErrorId)}
        aria-describedby={describedBy || undefined}
        onChange={(e) => {
          setText(e.target.value);
          if (isValidYear(e.target.value)) onCommit(e.target.value.trim());
        }}
        className={`w-full rounded-lg border bg-white dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 ${
          invalid
            ? 'border-rose-400 dark:border-rose-700 focus:ring-rose-500/20'
            : 'border-slate-300 dark:border-slate-700 focus:border-brand-600 focus:ring-brand-500/20'
        }`}
      />
      {invalid && (
        <p id={errorId} className="mt-1 text-[11px] font-medium text-rose-600 dark:text-rose-400">
          {YEAR_MESSAGE}
        </p>
      )}
    </div>
  );
};

/** "IPC 302", "ipc302" and "IPC-302" all filter by IPC-302. */
function toSectionFilter(raw: string): string {
  return parseSectionId(raw) ?? raw.trim();
}

export const StatsPage: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const { isDark } = useTheme();

  const section = searchParams.get('section') || '';
  const yearFrom = yearParam(searchParams.get('year_from'), 2023);
  const yearTo = yearParam(searchParams.get('year_to'), 2025);
  const outcome = searchParams.get('outcome') || '';

  const yearRangeInvalid = yearFrom > yearTo;

  const [sectionInput, setSectionInput] = useState(section ? formatSectionId(section) : '');
  const [showSuggestions, setShowSuggestions] = useState(false);

  useEffect(() => {
    setSectionInput(section ? formatSectionId(section) : '');
  }, [section]);

  const updateFilter = (updates: Record<string, string>) => {
    const next = new URLSearchParams(searchParams);
    Object.entries(updates).forEach(([k, v]) => {
      if (v) next.set(k, v);
      else next.delete(k);
    });
    setSearchParams(next);
  };

  const { data: suggestionsData } = useQuery({
    queryKey: ['stats-section-autocomplete', sectionInput],
    queryFn: () => searchSections(sectionInput),
    enabled: showSuggestions && sectionInput.trim().length > 0,
  });

  const baseParams = {
    section: section || undefined,
    year_from: yearFrom,
    year_to: yearTo,
    outcome: outcome || undefined,
  };

  const yearStats = useQuery({
    queryKey: ['stats', 'year', baseParams],
    queryFn: () => getStats({ ...baseParams, group_by: 'year' }),
    enabled: !yearRangeInvalid,
  });

  const outcomeStats = useQuery({
    queryKey: ['stats', 'outcome', baseParams],
    queryFn: () => getStats({ ...baseParams, group_by: 'outcome' }),
    enabled: !yearRangeInvalid,
  });

  const sectionStats = useQuery({
    queryKey: ['stats', 'section', baseParams],
    queryFn: () => getStats({ ...baseParams, group_by: 'section' }),
    enabled: !yearRangeInvalid,
  });

  // Highest count first, whatever order the API returns.
  const topSectionRows = [...(sectionStats.data?.rows ?? [])].sort((a, b) => b.count - a.count);

  const isLoading = yearStats.isLoading || outcomeStats.isLoading || sectionStats.isLoading;
  const anyError = yearStats.error || outcomeStats.error || sectionStats.error;
  const totalCount = yearStats.data?.total ?? 0;

  const gridStroke = isDark ? '#334155' : '#E2E8F0';
  const tickFill = isDark ? '#94A3B8' : '#475569';
  const axisLabel = { fill: tickFill, fontSize: 12 };
  const tooltipStyle = {
    backgroundColor: isDark ? '#0F172A' : '#FFFFFF',
    borderColor: isDark ? '#334155' : '#E2E8F0',
    borderRadius: '10px',
    color: isDark ? '#F1F5F9' : '#0F172A',
    fontSize: '12px',
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Judgment Statistics Dashboard"
        subtitle="Explore Supreme Court judgment counts by year, outcome, and most cited statutory provisions."
        actions={
          (section || outcome || yearFrom !== 2023 || yearTo !== 2025) && (
            <Button
              variant="secondary"
              size="sm"
              leftIcon={<FilterX className="h-3.5 w-3.5" />}
              onClick={() => setSearchParams({})}
            >
              Reset filters
            </Button>
          )
        }
      />

      {/* Filter Controls */}
      <Card padding="md">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="relative">
            <label
              htmlFor="stats-section"
              className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1"
            >
              Section filter
            </label>
            <input
              id="stats-section"
              type="text"
              value={sectionInput}
              onFocus={() => setShowSuggestions(true)}
              onBlur={() => window.setTimeout(() => setShowSuggestions(false), 180)}
              onChange={(e) => {
                setSectionInput(e.target.value);
                setShowSuggestions(true);
                if (!e.target.value) updateFilter({ section: '' });
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  updateFilter({ section: toSectionFilter(sectionInput) });
                  setShowSuggestions(false);
                }
              }}
              placeholder="e.g. IPC 302 or BNS 103(1)"
              aria-describedby="stats-section-hint"
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 focus:border-brand-600 focus:outline-none focus:ring-2 focus:ring-brand-500/20"
            />
            {showSuggestions && suggestionsData && suggestionsData.results.length > 0 && (
              <ul className="absolute z-20 mt-1 w-full max-h-48 overflow-auto rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 shadow-lg text-xs">
                {suggestionsData.results.slice(0, 8).map((item) => (
                  <li key={item.section_id}>
                    <button
                      type="button"
                      onMouseDown={() => {
                        setSectionInput(formatSectionId(item.section_id));
                        updateFilter({ section: item.section_id });
                        setShowSuggestions(false);
                      }}
                      className="w-full text-left px-3 py-2 hover:bg-brand-50 dark:hover:bg-slate-800 flex items-center justify-between gap-2"
                    >
                      <span className="font-mono font-semibold text-brand-900 dark:text-brand-200">
                        {formatSectionId(item.section_id)}
                      </span>
                      <span className="text-slate-500 dark:text-slate-400 truncate">{item.title}</span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
            <p id="stats-section-hint" className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
              Press Enter to apply. &ldquo;IPC 302&rdquo; and &ldquo;IPC-302&rdquo; both work.
            </p>
          </div>

          <YearInput
            id="stats-year-from"
            label="Year from"
            value={yearFrom}
            rangeErrorId={yearRangeInvalid ? 'stats-year-error' : undefined}
            onCommit={(year) => updateFilter({ year_from: year })}
          />

          <YearInput
            id="stats-year-to"
            label="Year to"
            value={yearTo}
            rangeErrorId={yearRangeInvalid ? 'stats-year-error' : undefined}
            onCommit={(year) => updateFilter({ year_to: year })}
          />

          <div>
            <label
              htmlFor="stats-outcome"
              className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1"
            >
              Outcome
            </label>
            <select
              id="stats-outcome"
              value={outcome}
              onChange={(e) => updateFilter({ outcome: e.target.value })}
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 focus:border-brand-600 focus:outline-none focus:ring-2 focus:ring-brand-500/20"
            >
              <option value="">All outcomes</option>
              {OUTCOMES.map((opt) => (
                <option key={opt} value={opt}>
                  {opt}
                </option>
              ))}
            </select>
          </div>
        </div>
      </Card>

      {yearRangeInvalid ? (
        <div
          id="stats-year-error"
          role="alert"
          className="rounded-xl border border-amber-200 dark:border-amber-800/70 bg-amber-50 dark:bg-amber-950/40 p-4 text-sm text-amber-900 dark:text-amber-200 flex items-start gap-3"
        >
          <AlertTriangle className="h-5 w-5 text-amber-600 dark:text-amber-400 shrink-0" aria-hidden="true" />
          <span>
            The start year ({yearFrom}) is after the end year ({yearTo}). Change one of them to see
            statistics.
          </span>
        </div>
      ) : (
        <RequestState
          isLoading={isLoading}
          error={anyError}
          onRetry={() => {
            yearStats.refetch();
            outcomeStats.refetch();
            sectionStats.refetch();
          }}
          loading={
            <div className="space-y-6" aria-busy="true">
              <Card padding="md"><Skeleton className="h-12 w-32" /></Card>
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <Card padding="lg"><Skeleton className="h-64 w-full" /></Card>
                <Card padding="lg"><Skeleton className="h-64 w-full" /></Card>
                <Card padding="lg" className="lg:col-span-2"><Skeleton className="h-72 w-full" /></Card>
              </div>
            </div>
          }
        >
          {() =>
            totalCount === 0 ? (
              <EmptyState
                title="No judgments match these filters"
                description="Try widening the year range or clearing the section and outcome filters."
              />
            ) : (
              <div className="space-y-6">
                <Card padding="md" className="flex items-center justify-between">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                      Matching Judgments
                    </p>
                    <p className="text-3xl sm:text-4xl font-bold text-brand-900 dark:text-brand-200 tabular-nums mt-0.5">
                      {totalCount.toLocaleString('en-IN')}
                    </p>
                  </div>
                  {section && (
                    <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300">
                      Filtered by{' '}
                      <span className="font-mono font-semibold text-brand-800 dark:text-brand-300">
                        {formatSectionId(section)}
                      </span>
                    </p>
                  )}
                </Card>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <Card padding="md" className="space-y-3">
                  <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                    Judgments per Year
                  </h2>
                  <div className="h-64 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={yearStats.data?.rows ?? []} margin={{ top: 8, right: 8, bottom: 20, left: 8 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} />
                        <XAxis
                          dataKey="label"
                          tick={{ fontSize: 12, fill: tickFill }}
                          label={{ value: 'Year', position: 'insideBottom', offset: -12, ...axisLabel }}
                        />
                        <YAxis
                          allowDecimals={false}
                          tick={{ fontSize: 12, fill: tickFill }}
                          label={{ value: 'Judgments', angle: -90, position: 'insideLeft', ...axisLabel }}
                        />
                        <Tooltip contentStyle={tooltipStyle} />
                        <Bar
                          dataKey="count"
                          name="Judgments"
                          fill={isDark ? '#5789C3' : '#1E3A5F'}
                          radius={[6, 6, 0, 0]}
                        />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </Card>

                <Card padding="md" className="space-y-3">
                  <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                    Case Outcomes
                  </h2>
                  <div className="h-64 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart
                        data={outcomeStats.data?.rows ?? []}
                        layout="vertical"
                        margin={{ top: 8, right: 16, bottom: 20, left: 24 }}
                      >
                        <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} />
                        <XAxis
                          type="number"
                          allowDecimals={false}
                          tick={{ fontSize: 12, fill: tickFill }}
                          label={{ value: 'Judgments', position: 'insideBottom', offset: -12, ...axisLabel }}
                        />
                        <YAxis
                          type="category"
                          dataKey="label"
                          width={112}
                          interval={0}
                          tick={{ fontSize: 11, fill: tickFill }}
                          label={{ value: 'Outcome', angle: -90, position: 'insideLeft', offset: -16, ...axisLabel }}
                        />
                        <Tooltip contentStyle={tooltipStyle} />
                        <Bar dataKey="count" name="Judgments" fill="#C58A32" radius={[0, 6, 6, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </Card>

                <Card padding="md" className="lg:col-span-2 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                      Top Cited Sections
                    </h2>
                    <span className="text-xs text-slate-500 dark:text-slate-400">
                      Click any bar to filter by section
                    </span>
                  </div>
                  <div className="h-80 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart
                        data={topSectionRows}
                        layout="vertical"
                        margin={{ top: 8, left: 24, right: 20, bottom: 20 }}
                      >
                        <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} />
                        <XAxis
                          type="number"
                          allowDecimals={false}
                          tick={{ fontSize: 12, fill: tickFill }}
                          label={{ value: 'Judgments', position: 'insideBottom', offset: -12, ...axisLabel }}
                        />
                        <YAxis
                          type="category"
                          dataKey="label"
                          width={110}
                          tickFormatter={formatSectionId}
                          tick={{ fontSize: 12, fill: tickFill }}
                          label={{ value: 'Section', angle: -90, position: 'insideLeft', offset: -16, ...axisLabel }}
                        />
                        <Tooltip contentStyle={tooltipStyle} />
                        <Bar
                          dataKey="count"
                          name="Judgments"
                          fill={isDark ? '#3B6EB0' : '#2B5082'}
                          radius={[0, 6, 6, 0]}
                          className="cursor-pointer"
                          onClick={(entry) => {
                            if (entry?.label) {
                              setSectionInput(formatSectionId(entry.label));
                              updateFilter({ section: entry.label });
                            }
                          }}
                        />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </Card>
              </div>
              </div>
            )
          }
        </RequestState>
      )}
    </div>
  );
};
