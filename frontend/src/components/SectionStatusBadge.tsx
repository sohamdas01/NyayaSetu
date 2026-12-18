import React from 'react';
import { isRepealedLaw, isRepealedStatus } from '@/lib/sections';
import { Badge } from './Badge';

export interface SectionStatusBadgeProps {
  sectionId: string;
  /** Status from the API. When missing, the law code decides (IPC, CrPC, IEA are repealed). */
  status?: string;
}

export const SectionStatusBadge: React.FC<SectionStatusBadgeProps> = ({ sectionId, status }) => {
  const repealed = status ? isRepealedStatus(status) : isRepealedLaw(sectionId);
  return <Badge variant={repealed ? 'warning' : 'success'}>{repealed ? 'Repealed' : 'In force'}</Badge>;
};
