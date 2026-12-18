export type LawCode =
  | 'IPC'
  | 'CrPC'
  | 'IEA'
  | 'BNS'
  | 'BNSS'
  | 'BSA'
  | 'Constitution';

export type ErrorCode =
  | 'INVALID_INPUT'
  | 'NOT_FOUND'
  | 'FILE_TOO_LARGE'
  | 'UNSUPPORTED_TYPE'
  | 'AI_TIMEOUT'
  | 'INTERNAL'
  | 'NETWORK_ERROR';

export interface ApiErrorBody {
  error: {
    code: ErrorCode | string;
    message: string;
  };
}

export interface QueryRequest {
  query: string;
  top_k_cases?: number;
}

export interface Citation {
  ref: string;
  type: 'section' | 'case';
  id: string;
  title: string;
  verified: boolean;
}

export interface SimilarCase {
  case_id: string;
  title: string;
  year: number;
  outcome: string;
  score: number;
  snippet: string;
  sections: string[];
}

export interface PossibleSection {
  ipc: string;
  bns: string | null;
  title: string;
  score: number;
  above_threshold: boolean;
}

export interface QueryResponse {
  query_id: string;
  route: 'lookup' | 'research';
  answer: string;
  citations: Citation[];
  similar_cases: SimilarCase[];
  possible_sections: PossibleSection[];
  warnings: string[];
  data_as_of: string;
  latency_ms: number;
}

export interface UploadResponse {
  filename: string;
  file_type: string;
  pages: number;
  text: string;
  truncated: boolean;
}

export interface TranscribeResponse {
  text: string;
  duration_sec: number;
  language: string;
}

export interface SectionEquivalent {
  section_id: string;
  title: string;
  note: string;
}

export interface SectionDetail {
  section_id: string;
  law: LawCode | string;
  number: string;
  title: string;
  text: string;
  status: 'repealed' | 'in_force' | string;
  equivalents: SectionEquivalent[];
}

export type SectionSearchItem = Omit<SectionDetail, 'text'>;

export interface SectionSearchResponse {
  results: SectionSearchItem[];
}

export interface CaseParagraph {
  no: number;
  role: string | null;
  text: string;
}

export interface CaseDetail {
  case_id: string;
  title: string;
  date: string;
  year: number;
  bench: string[];
  outcome: string;
  sections: string[];
  paragraphs: CaseParagraph[];
  source_url: string;
}

export type StatsGroupBy = 'year' | 'outcome' | 'section';

export interface StatsParams {
  section?: string;
  year_from?: number;
  year_to?: number;
  outcome?: string;
  group_by?: StatsGroupBy;
}

export interface StatsRow {
  label: string;
  count: number;
}

export interface StatsResponse {
  filters: {
    section?: string;
    year_from?: number;
    year_to?: number;
    outcome?: string;
  };
  group_by: StatsGroupBy;
  rows: StatsRow[];
  total: number;
}

export interface HistoryItem {
  query_id: string;
  query: string;
  route: 'lookup' | 'research';
  created_at: string;
}

export interface HistoryResponse {
  items: HistoryItem[];
}

export interface HealthResponse {
  status: string;
  models_loaded: boolean;
  data_as_of: string;
  judgments_indexed: number;
}

// ---------------------------------------------------------------------------
// Auth (POST /api/auth/signup, POST /api/auth/login, GET /api/auth/me,
// POST /api/auth/logout). Not yet in contracts/api_contract.md.
// ---------------------------------------------------------------------------

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  created_at: string;
}

export interface SignupRequest {
  name: string;
  email: string;
  password: string;
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface AuthResponse {
  token: string;
  user: AuthUser;
}

export interface MeResponse {
  user: AuthUser;
}
