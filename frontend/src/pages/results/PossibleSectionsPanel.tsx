import React from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import type { PossibleSection } from '@/types/api';
import { Card, ConfidenceBar, SectionChip } from '@/components';

interface PossibleSectionsPanelProps {
  sections: PossibleSection[];
}

export const PossibleSectionsPanel: React.FC<PossibleSectionsPanelProps> = ({ sections }) => {
  const { t } = useTranslation();
  const navigate = useNavigate();

  const primary = sections.filter((s) => s.above_threshold);
  const secondary = sections.filter((s) => !s.above_threshold);

  const renderItem = (sec: PossibleSection, muted: boolean) => (
    <div
      key={`${sec.ipc}-${sec.bns ?? 'other'}`}
      className={`p-3 rounded-xl border space-y-2 ${
        muted
          ? 'border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40'
          : 'border-brand-100 dark:border-slate-700 bg-white dark:bg-slate-900/90'
      }`}
    >
      <div className="flex items-start justify-between gap-2">
        <SectionChip
          ipc={sec.ipc}
          bns={sec.bns}
          title={sec.title}
          muted={muted}
          onClick={() => navigate(`/sections/${encodeURIComponent(sec.ipc)}`)}
        />
      </div>
      <p
        className={`text-xs font-medium ${
          muted ? 'text-slate-600 dark:text-slate-400' : 'text-slate-800 dark:text-slate-200'
        }`}
      >
        {sec.title}
      </p>
      <ConfidenceBar score={sec.score} muted={muted} />
    </div>
  );

  return (
    <Card padding="md" className="space-y-4 print-break-avoid">
      <div>
        <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
          {t('results.sectionsPanel.title')}
        </h2>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          {t('results.sectionsPanel.subtitle')}
        </p>
      </div>

      {sections.length === 0 ? (
        <p className="text-xs text-slate-500 dark:text-slate-400">
          {t('results.sectionsPanel.empty')}
        </p>
      ) : (
        <div className="space-y-4">
          {primary.length > 0 && (
            <div className="space-y-2.5">{primary.map((s) => renderItem(s, false))}</div>
          )}

          {secondary.length > 0 && (
            <div className="space-y-2.5 pt-2 border-t border-slate-100 dark:border-slate-800">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                {t('results.sectionsPanel.alsoConsider')}
              </h3>
              {secondary.map((s) => renderItem(s, true))}
            </div>
          )}
        </div>
      )}
    </Card>
  );
};
