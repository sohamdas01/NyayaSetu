/** Judgment outcomes, as listed in contracts/api_contract.md (§5). Use this list everywhere. */
export const OUTCOMES = [
  'Appeal allowed',
  'Appeal dismissed',
  'Partly allowed',
  'Disposed of',
  'Unknown',
] as const;

export type Outcome = (typeof OUTCOMES)[number];
