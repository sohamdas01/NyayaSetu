import type { LawCode } from '@/types/api';

/**
 * Section ID helpers. Canonical IDs follow the contract: `<LAW>-<number>`,
 * e.g. IPC-302, IPC-304B, BNS-103(1), Constitution-21.
 */

const LAW_ALIASES: Record<string, LawCode> = {
  ipc: 'IPC',
  crpc: 'CrPC',
  iea: 'IEA',
  bns: 'BNS',
  bnss: 'BNSS',
  bsa: 'BSA',
  constitution: 'Constitution',
  article: 'Constitution',
  art: 'Constitution',
};

// "IPC 302", "IPC-302", "ipc302", "BNS 103(1)", "IPC 304B", "Article 21", "Section 302".
// BNSS is listed before BNS so the longer code wins.
const SECTION_REF =
  /\b(ipc|crpc|iea|bnss|bns|bsa|constitution|article|art\.?|section|sec\.?)\s*(?:-|:|\.)?\s*(\d+[a-z]{0,2})((?:\(\s*[0-9a-z]+\s*\))*)/i;

function toCanonical(lawToken: string, number: string, subs: string): string {
  const key = lawToken.toLowerCase().replace(/\.$/, '');
  // A bare "Section N" is read as IPC, as in the backend router.
  const law = key === 'section' || key === 'sec' ? 'IPC' : LAW_ALIASES[key];
  const cleanSubs = subs.replace(/\s+/g, '');
  return `${law}-${number.toUpperCase()}${cleanSubs}`;
}

/** First section reference found anywhere in free text, as a canonical ID. */
export function findSectionRef(text: string): string | null {
  const match = text.match(SECTION_REF);
  return match ? toCanonical(match[1], match[2], match[3] ?? '') : null;
}

/**
 * Parse input that should be a single section ID ("IPC 302", "IPC-302",
 * "ipc302", "bns 103(1)"). Returns the canonical ID, or null if the input is
 * not a section reference.
 */
export function parseSectionId(raw: string): string | null {
  const trimmed = raw.trim();
  const match = trimmed.match(SECTION_REF);
  if (!match || match.index !== 0 || match[0].length !== trimmed.length) return null;
  return toCanonical(match[1], match[2], match[3] ?? '');
}

/** "IPC-302" -> "IPC 302", "BNS-103(1)" -> "BNS 103(1)", "Constitution-21" -> "Article 21". */
export function formatSectionId(id: string): string {
  const dash = id.indexOf('-');
  if (dash <= 0) return id;
  const law = id.slice(0, dash);
  const rest = id.slice(dash + 1);
  return law === 'Constitution' ? `Article ${rest}` : `${law} ${rest}`;
}

/** The contract sends "repealed" or e.g. "repealed (replaced by BNS from 1 July 2024)". */
export function isRepealedStatus(status: string): boolean {
  return status.trim().toLowerCase().startsWith('repealed');
}
