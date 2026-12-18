import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ArrowRight, BookOpen, Search } from 'lucide-react';
import { searchSections } from '@/api/client';
import type { LawCode } from '@/types/api';
import {
  Badge,
  Card,
  CardSkeleton,
  EmptyState,
  PageHeader,
  RequestState,
} from '@/components';
import { formatSectionId, isRepealedStatus } from '@/lib/sections';

const LAW_FILTERS: Array<{ label: string; value: LawCode | '' }> = [
  { label: 'All Laws', value: '' },
  { label: 'IPC', value: 'IPC' },
  { label: 'BNS', value: 'BNS' },
  { label: 'CrPC', value: 'CrPC' },
  { label: 'BNSS', value: 'BNSS' },
  { label: 'IEA', value: 'IEA' },
  { label: 'BSA', value: 'BSA' },
  { label: 'Constitution', value: 'Constitution' },
];

export const SectionsSearchPage: React.FC = () => {
  const [input, setInput] = useState('');
  const [debouncedQuery, setDebouncedQuery] = useState('');
  const [selectedLaw, setSelectedLaw] = useState<LawCode | ''>('');

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedQuery(input);
    }, 300);
    return () => window.clearTimeout(timer);
  }, [input]);

  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ['sections-search', debouncedQuery, selectedLaw],
    queryFn: () => searchSections(debouncedQuery, selectedLaw),
  });

  const results = data?.results ?? [];

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      <PageHeader
        title="Statutory Lookup & IPC ↔ BNS Converter"
        subtitle="Search across 2,721 sections from IPC, BNS, CrPC, BNSS, Evidence Act, BSA, and the Constitution of India."
      />

      <Card padding="md" className="space-y-4">
        <div className="relative">
          <Search
            className="h-4 w-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2"
            aria-hidden="true"
          />
          <input
            type="search"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder='Search by section number or keyword (e.g. "302", "murder", "Article 21", "420")...'
            aria-label="Search statutory sections"
            className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 pl-10 pr-4 py-2.5 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:border-brand-600 focus:outline-none focus:ring-2 focus:ring-brand-500/20"
          />
        </div>

        <div className="flex flex-wrap gap-2" role="group" aria-label="Filter by law">
          {LAW_FILTERS.map((law) => {
            const active = selectedLaw === law.value;
            return (
              <button
                key={law.label}
                type="button"
                onClick={() => setSelectedLaw(law.value)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 ${
                  active
                    ? 'bg-brand-800 dark:bg-brand-600 text-white border-brand-800 dark:border-brand-600'
                    : 'bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-700'
                }`}
              >
                {law.label}
              </button>
            );
          })}
        </div>
      </Card>

      <RequestState
        isLoading={isLoading}
        error={error}
        onRetry={() => refetch()}
        loading={
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4" aria-busy="true">
            <CardSkeleton />
            <CardSkeleton />
            <CardSkeleton />
            <CardSkeleton />
          </div>
        }
      >
        {() =>
          results.length === 0 ? (
            <EmptyState
              title="No matching sections found"
              description="Try a different section number (such as 302, 103(1), 420) or clear the law filter."
            />
          ) : (
            <div className="space-y-3">
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Showing {results.length} {results.length === 1 ? 'section' : 'sections'}
              </p>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {results.map((item) => (
                  <Link
                    key={item.section_id}
                    to={`/sections/${encodeURIComponent(item.section_id)}`}
                    className="block focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 rounded-xl"
                  >
                    <Card interactive padding="md" className="h-full flex flex-col justify-between gap-3">
                      <div className="space-y-2">
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2">
                            <BookOpen
                              className="h-4 w-4 text-brand-700 dark:text-brand-400 shrink-0"
                              aria-hidden="true"
                            />
                            <span className="font-mono font-bold text-sm text-brand-900 dark:text-brand-200">
                              {formatSectionId(item.section_id)}
                            </span>
                          </div>
                          <Badge variant={isRepealedStatus(item.status) ? 'warning' : 'success'}>
                            {isRepealedStatus(item.status) ? 'Repealed' : 'In force'}
                          </Badge>
                        </div>
                        <h2 className="text-sm sm:text-base font-semibold text-slate-900 dark:text-slate-100">
                          {item.title}
                        </h2>
                      </div>

                      <div className="flex items-center justify-between pt-2 border-t border-slate-100 dark:border-slate-800 text-xs">
                        {item.equivalents.length > 0 ? (
                          <span className="inline-flex items-center gap-1.5 font-mono text-brass-700 dark:text-brass-300 font-medium">
                            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                            {item.equivalents.map((e) => formatSectionId(e.section_id)).join(', ')}
                          </span>
                        ) : (
                          <span className="text-slate-400 dark:text-slate-500">
                            No cross-code mapping
                          </span>
                        )}
                        <span className="text-brand-700 dark:text-brand-300 font-medium">
                          Compare →
                        </span>
                      </div>
                    </Card>
                  </Link>
                ))}
              </div>
            </div>
          )
        }
      </RequestState>
    </div>
  );
};
