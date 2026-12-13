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
import { FilterX } from 'lucide-react';
import { getStats, searchSections } from '@/api/client';
import { useTheme } from '@/context/ThemeContext';
import {
  Button,
  Card,
  EmptyState,
  ErrorBanner,
  PageHeader,
  Skeleton,
} from '@/components';

const OUTCOME_OPTIONS = ['', 'Appeal dismissed', 'Appeal allowed', 'Disposed of', 'Unknown'];

export const StatsPage: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const { isDark } = useTheme();

  const section = searchParams.get('section') || '';
  const yearFrom = Number(searchParams.get('year_from') || 2023);
  const yearTo = Number(searchParams.get('year_to') || 2025);
  const outcome = searchParams.get('outcome') || '';

  const [sectionInput, setSectionInput] = useState(section);
  const [showSuggestions, setShowSuggestions] = useState(false);

  useEffect(() => {
    setSectionInput(section);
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
  });

  const outcomeStats = useQuery({
    queryKey: ['stats', 'outcome', baseParams],
    queryFn: () => getStats({ ...baseParams, group_by: 'outcome' }),
  });

  const sectionStats = useQuery({
    queryKey: ['stats', 'section', baseParams],
    queryFn: () => getStats({ ...baseParams, group_by: 'section' }),
  });

  const isLoading = yearStats.isLoading || outcomeStats.isLoading || sectionStats.isLoading;
  const anyError = yearStats.error || outcomeStats.error || sectionStats.error;
  const totalCount = yearStats.data?.total ?? 0;

  const gridStroke = isDark ? '#334155' : '#E2E8F0';
  const tickFill = isDark ? '#94A3B8' : '#475569';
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
                  updateFilter({ section: sectionInput.trim() });
                  setShowSuggestions(false);
                }
              }}
              placeholder="e.g. IPC-302 or BNS-103(1)"
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 focus:border-brand-600 focus:outline-none focus:ring-2 focus:ring-brand-500/20"
            />
            {showSuggestions && suggestionsData && suggestionsData.results.length > 0 && (
              <ul className="absolute z-20 mt-1 w-full max-h-48 overflow-auto rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 shadow-lg text-xs">
                {suggestionsData.results.slice(0, 8).map((item) => (
                  <li key={item.section_id}>
                    <button
                      type="button"
                      onMouseDown={() => {
                        setSectionInput(item.section_id);
                        updateFilter({ section: item.section_id });
                        setShowSuggestions(false);
                      }}
                      className="w-full text-left px-3 py-2 hover:bg-brand-50 dark:hover:bg-slate-800 flex items-center justify-between gap-2"
                    >
                      <span className="font-mono font-semibold text-brand-900 dark:text-brand-200">
                        {item.section_id}
                      </span>
                      <span className="text-slate-500 dark:text-slate-400 truncate">{item.title}</span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div>
            <label
              htmlFor="stats-year-from"
              className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1"
            >
              Year from
            </label>
            <input
              id="stats-year-from"
              type="number"
              min={1950}
              max={2030}
              value={yearFrom}
              onChange={(e) => updateFilter({ year_from: e.target.value || '2023' })}
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 focus:border-brand-600 focus:outline-none focus:ring-2 focus:ring-brand-500/20"
            />
          </div>

          <div>
            <label
              htmlFor="stats-year-to"
              className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1"
            >
              Year to
            </label>
            <input
              id="stats-year-to"
              type="number"
              min={1950}
              max={2030}
              value={yearTo}
              onChange={(e) => updateFilter({ year_to: e.target.value || '2025' })}
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 focus:border-brand-600 focus:outline-none focus:ring-2 focus:ring-brand-500/20"
            />
          </div>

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
              {OUTCOME_OPTIONS.map((opt) => (
                <option key={opt || 'all'} value={opt}>
                  {opt || 'All outcomes'}
                </option>
              ))}
            </select>
          </div>
        </div>
      </Card>

      {anyError && (
        <ErrorBanner
          error={anyError}
          onRetry={() => {
            yearStats.refetch();
            outcomeStats.refetch();
            sectionStats.refetch();
          }}
        />
      )}

      {/* Total KPI */}
      <Card padding="md" className="flex items-center justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            Matching Judgments
          </p>
          {isLoading ? (
            <Skeleton className="h-9 w-24 mt-1" />
          ) : (
            <p className="text-3xl sm:text-4xl font-bold text-brand-900 dark:text-brand-200 tabular-nums mt-0.5">
              {totalCount.toLocaleString()}
            </p>
          )}
        </div>
        {section && (
          <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300">
            Filtered by{' '}
            <span className="font-mono font-semibold text-brand-800 dark:text-brand-300">
              {section}
            </span>
          </p>
        )}
      </Card>

      {isLoading ? (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Card padding="lg"><Skeleton className="h-64 w-full" /></Card>
          <Card padding="lg"><Skeleton className="h-64 w-full" /></Card>
          <Card padding="lg" className="lg:col-span-2"><Skeleton className="h-72 w-full" /></Card>
        </div>
      ) : totalCount === 0 ? (
        <EmptyState
          title="No judgments match these filters"
          description="Try widening the year range or clearing the section and outcome filters."
        />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Card padding="md" className="space-y-3">
            <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">
              Judgments per Year
            </h2>
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={yearStats.data?.rows ?? []}>
                  <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} />
                  <XAxis dataKey="label" tick={{ fontSize: 12, fill: tickFill }} />
                  <YAxis tick={{ fontSize: 12, fill: tickFill }} />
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
                <BarChart data={outcomeStats.data?.rows ?? []}>
                  <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} />
                  <XAxis dataKey="label" tick={{ fontSize: 11, fill: tickFill }} />
                  <YAxis tick={{ fontSize: 12, fill: tickFill }} />
                  <Tooltip contentStyle={tooltipStyle} />
                  <Bar dataKey="count" name="Judgments" fill="#C58A32" radius={[6, 6, 0, 0]} />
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
                  data={sectionStats.data?.rows ?? []}
                  layout="vertical"
                  margin={{ left: 24, right: 20 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} />
                  <XAxis type="number" tick={{ fontSize: 12, fill: tickFill }} />
                  <YAxis
                    type="category"
                    dataKey="label"
                    width={110}
                    tick={{ fontSize: 12, fill: tickFill }}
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
                        setSectionInput(entry.label);
                        updateFilter({ section: entry.label });
                      }
                    }}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </Card>
        </div>
      )}
    </div>
  );
};
