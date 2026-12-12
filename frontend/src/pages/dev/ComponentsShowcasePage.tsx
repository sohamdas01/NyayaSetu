import React from 'react';
import { ApiError } from '@/api/client';
import {
  Badge,
  Button,
  Card,
  CardSkeleton,
  ConfidenceBar,
  Disclaimer,
  EmptyState,
  ErrorBanner,
  OutcomeBadge,
  PageHeader,
  SectionChip,
} from '@/components';

export const ComponentsShowcasePage: React.FC = () => {
  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <PageHeader
        title="NyayaSetu Design System"
        subtitle="Shared UI primitives used across Frontend A and Frontend B."
        backTo={{ label: 'Home', path: '/' }}
      />

      <Card padding="lg" className="space-y-4">
        <h2 className="text-sm font-bold uppercase tracking-wider text-slate-500">Buttons</h2>
        <div className="flex flex-wrap gap-3">
          <Button variant="primary">Primary</Button>
          <Button variant="secondary">Secondary</Button>
          <Button variant="ghost">Ghost</Button>
          <Button variant="danger">Danger</Button>
          <Button variant="primary" loading>
            Loading
          </Button>
        </div>
      </Card>

      <Card padding="lg" className="space-y-4">
        <h2 className="text-sm font-bold uppercase tracking-wider text-slate-500">
          Badges &amp; Outcome Badges
        </h2>
        <div className="flex flex-wrap gap-2">
          <Badge variant="neutral">Neutral</Badge>
          <Badge variant="brand">Brand</Badge>
          <Badge variant="brass">Brass</Badge>
          <Badge variant="success">In force</Badge>
          <Badge variant="warning">Repealed</Badge>
          <OutcomeBadge outcome="Appeal dismissed" />
          <OutcomeBadge outcome="Appeal allowed" />
          <OutcomeBadge outcome="Disposed of" />
          <OutcomeBadge outcome="Unknown" />
        </div>
      </Card>

      <Card padding="lg" className="space-y-4">
        <h2 className="text-sm font-bold uppercase tracking-wider text-slate-500">
          Section Chips &amp; Confidence Bars
        </h2>
        <div className="flex flex-wrap gap-2">
          <SectionChip ipc="IPC-302" bns="BNS-103(1)" title="Punishment for murder" onClick={() => {}} />
          <SectionChip ipc="IPC-161" bns={null} muted onClick={() => {}} />
        </div>
        <div className="space-y-2 max-w-md">
          <ConfidenceBar score={0.91} />
          <ConfidenceBar score={0.42} muted />
        </div>
      </Card>

      <ErrorBanner
        error={new ApiError('AI_TIMEOUT', 'Example timeout error banner with retry action.', 504)}
        onRetry={() => {}}
      />

      <EmptyState
        title="Example Empty State"
        description="Shown when no results or unknown IDs are returned."
      />

      <CardSkeleton />

      <Disclaimer dataAsOf="2025-12-31" />
    </div>
  );
};
