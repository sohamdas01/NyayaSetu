import axios from 'axios';
import type {
  ApiErrorBody,
  AuthResponse,
  AuthUser,
  CaseDetail,
  LoginRequest,
  MeResponse,
  SimilarCase,
  SignupRequest,
  ErrorCode,
  HealthResponse,
  HistoryItem,
  HistoryResponse,
  LawCode,
  QueryRequest,
  QueryResponse,
  SectionDetail,
  SectionSearchResponse,
  StatsParams,
  StatsResponse,
  TranscribeResponse,
  UploadResponse,
} from '@/types/api';
import {
  BASE_MOCK_HEALTH,
  BASE_MOCK_QUERY,
  BASE_MOCK_STATS,
  BASE_MOCK_TRANSCRIBE,
  BASE_MOCK_UPLOAD,
  INITIAL_MOCK_HISTORY,
  MOCK_CASES_CATALOG,
  MOCK_RESEARCH_FIXTURES,
  MOCK_SECTIONS_CATALOG,
  type MockFixtureKey,
} from './mockData';
import { OUTCOMES, type Outcome } from '@/lib/outcomes';
import { findSectionRef, formatSectionId, parseSectionId, sectionsMatch } from '@/lib/sections';
import { clearSession, getStoredUser, getToken, notifyUnauthorized } from './session';

export class ApiError extends Error {
  public readonly code: ErrorCode | string;
  public readonly status?: number;

  constructor(code: ErrorCode | string, message: string, status?: number) {
    super(message);
    this.name = 'ApiError';
    this.code = code;
    this.status = status;
  }
}

/**
 * Mock mode: on when VITE_USE_MOCKS=true. When the variable is unset it
 * defaults to on for `npm run dev` and off for production builds.
 */
const RAW_USE_MOCKS = import.meta.env.VITE_USE_MOCKS?.trim().toLowerCase();
export const USE_MOCKS =
  RAW_USE_MOCKS === undefined || RAW_USE_MOCKS === ''
    ? import.meta.env.DEV
    : RAW_USE_MOCKS === 'true';

const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || import.meta.env.VITE_API_URL || 'http://localhost:8000';

/** Most requests should answer quickly; fail fast so the UI can offer a retry. */
const DEFAULT_TIMEOUT_MS = 10_000;
/** Query, upload and transcribe run the AI models (backend limit: 25 s). */
const LONG_TIMEOUT_MS = 30_000;

const http = axios.create({
  baseURL: API_BASE_URL,
  timeout: DEFAULT_TIMEOUT_MS,
});

const AUTH_ENDPOINTS = ['/api/auth/login', '/api/auth/signup', '/api/auth/logout'];

http.interceptors.request.use((config) => {
  const token = getToken();
  if (token) {
    config.headers.set('Authorization', `Bearer ${token}`);
  }
  return config;
});

http.interceptors.response.use(
  (response) => response,
  (error: unknown) => {
    if (
      axios.isAxiosError(error) &&
      error.response?.status === 401 &&
      !AUTH_ENDPOINTS.includes(error.config?.url ?? '')
    ) {
      // Expired or invalid token: drop the session and send the user to sign in.
      clearSession();
      notifyUnauthorized();
    }
    return Promise.reject(error);
  },
);

export const SERVICE_UNAVAILABLE_MESSAGE = 'Service unavailable. Please try again.';

function toApiError(err: unknown): ApiError {
  if (err instanceof ApiError) return err;
  if (axios.isAxiosError(err)) {
    const status = err.response?.status;
    const data = err.response?.data as Partial<ApiErrorBody> | undefined;
    if (data?.error?.code && data.error.message) {
      return new ApiError(data.error.code, data.error.message, status);
    }
    if (!err.response) {
      // No response at all: server down, CORS, offline, or our own timeout.
      if (err.code === 'ECONNABORTED' && err.config?.url === '/api/query') {
        return new ApiError('AI_TIMEOUT', 'The research took too long. Please try again.', 504);
      }
      return new ApiError('NETWORK_ERROR', SERVICE_UNAVAILABLE_MESSAGE);
    }
    if (status === 401) return new ApiError('UNAUTHORIZED', 'Please sign in again.', 401);
    if (status === 404) return new ApiError('NOT_FOUND', 'Not found.', 404);
    if (status === 504) {
      return new ApiError('AI_TIMEOUT', 'The research took too long. Please try again.', 504);
    }
    if (status === 502 || status === 503) {
      return new ApiError('NETWORK_ERROR', SERVICE_UNAVAILABLE_MESSAGE, status);
    }
    return new ApiError('INTERNAL', 'Something went wrong. Please try again.', status);
  }
  return new ApiError('INTERNAL', 'Something went wrong. Please try again.');
}

/** The backend could not be reached (no response, 502 or 503). */
export function isConnectionError(err: unknown): boolean {
  return err instanceof ApiError && err.code === 'NETWORK_ERROR';
}

/** HTTP 404 from the backend (or the mock equivalent). */
export function isNotFoundError(err: unknown): boolean {
  return err instanceof ApiError && err.status === 404;
}

const delay = (ms = 600) => new Promise((resolve) => setTimeout(resolve, ms));

const MOCK_HISTORY_STORAGE_PREFIX = 'nyayasetu_mock_history:';
const MOCK_QUERIES_STORAGE_KEY = 'nyayasetu_mock_queries';

const INITIAL_QUERY_ENTRIES: Array<[string, QueryResponse]> = [
  // Stored results for the two items in contracts/mocks/history.json
  ['q_8f3a21', { ...MOCK_RESEARCH_FIXTURES.murder, query_id: 'q_8f3a21' }],
  // Built exactly like a fresh "What is IPC 420?" lookup.
  ['q_51c0d9', buildMockLookup('q_51c0d9', resolveMockSection('IPC-420')!)],
];

/** Mock history is kept per signed-in email, like the real per-user history. */
function mockHistoryKey(): string {
  const email = getStoredUser()?.email.trim().toLowerCase() || 'guest';
  return `${MOCK_HISTORY_STORAGE_PREFIX}${email}`;
}

function loadMockHistory(): HistoryItem[] {
  try {
    const raw = localStorage.getItem(mockHistoryKey());
    if (raw) return JSON.parse(raw) as HistoryItem[];
  } catch {
    // Ignore storage issues
  }
  return [...INITIAL_MOCK_HISTORY];
}

function saveMockHistory(items: HistoryItem[]) {
  try {
    localStorage.setItem(mockHistoryKey(), JSON.stringify(items));
  } catch {
    // Ignore storage issues
  }
}

function loadMockQueries(): Map<string, QueryResponse> {
  const map = new Map<string, QueryResponse>();
  try {
    const raw = localStorage.getItem(MOCK_QUERIES_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Record<string, QueryResponse>;
      Object.entries(parsed).forEach(([k, v]) => map.set(k, v));
    }
  } catch {
    // Ignore storage issues
  }
  // Built-in results always win over copies saved by an older version.
  INITIAL_QUERY_ENTRIES.forEach(([k, v]) => map.set(k, v));
  return map;
}

function saveMockQueries(map: Map<string, QueryResponse>) {
  try {
    const obj: Record<string, QueryResponse> = {};
    map.forEach((v, k) => {
      obj[k] = v;
    });
    localStorage.setItem(MOCK_QUERIES_STORAGE_KEY, JSON.stringify(obj));
  } catch {
    // Ignore storage issues
  }
}

// Persistent mock store so Results survive refreshes
const mockQueryStore = loadMockQueries();

/** Find a catalog section; "BNS-103" falls back to the first subsection, BNS-103(1). */
function resolveMockSection(canonicalId: string): SectionDetail | undefined {
  const id = canonicalId.toLowerCase();
  const exact = MOCK_SECTIONS_CATALOG.find((s) => s.section_id.toLowerCase() === id);
  if (exact || id.includes('(')) return exact;
  return MOCK_SECTIONS_CATALOG.find((s) => s.section_id.toLowerCase().startsWith(`${id}(`));
}

function findMockSection(rawId: string): SectionDetail | undefined {
  return resolveMockSection(parseSectionId(rawId) ?? rawId.trim());
}

/** Words that ask for judgments, which always means a research query. */
const RESEARCH_WORDS = /\b(find|judgments?|cases?|citing|cited|precedents?)\b/i;

/** Mock version of the backend router: short questions naming one section are lookups. */
function detectMockLookup(text: string): SectionDetail | undefined {
  if (RESEARCH_WORDS.test(text) || /\band\b/i.test(text)) return undefined;
  if (text.split(/\s+/).length >= 12) return undefined;
  const ref = findSectionRef(text);
  return ref ? resolveMockSection(ref) : undefined;
}

const FIXTURE_KEYWORDS: Array<[MockFixtureKey, RegExp]> = [
  ['dowry', /dowry|dahej|304\s*-?\s*b\b|498\s*-?\s*a\b|bns[\s-]*8[056]\b|in-laws|matrimonial/],
  ['theft', /theft|thief|burglar|house-?break|broke into|break into|stole|stolen|\b380\b|\b457\b|bns[\s-]*305\b|331\s*\(4\)/],
  ['cheating', /cheat|fraud|forg|deceiv|\b42\d\b|\b46[78]\b|\b471\b|318\s*\(4\)|title deed|advance (money|payment)/],
  ['murder', /murder|kill|knife|stab|homicide|\b30[247]\b|103\s*\(1\)|weapon|attack|assault|died|death/],
];

/** Example fixture whose keywords match, or a neutral sample answer. */
function pickMockFixture(text: string): MockFixtureKey {
  const t = text.toLowerCase();
  return FIXTURE_KEYWORDS.find(([, pattern]) => pattern.test(t))?.[0] ?? 'sample';
}

function buildMockLookup(queryId: string, section: SectionDetail): QueryResponse {
  const eq = section.equivalents[0];
  const isIpc = section.law === 'IPC';
  const isBns = section.law === 'BNS';
  return {
    query_id: queryId,
    route: 'lookup',
    answer: `${formatSectionId(section.section_id)} — "${section.title}": ${section.text} [S1]${
      eq ? ` Its mapped equivalent is ${formatSectionId(eq.section_id)} (${eq.title}) [S2].` : ''
    }`,
    citations: [
      { ref: 'S1', type: 'section', id: section.section_id, title: section.title, verified: true },
      ...(eq
        ? [{ ref: 'S2', type: 'section' as const, id: eq.section_id, title: eq.title, verified: true }]
        : []),
    ],
    similar_cases: [],
    possible_sections:
      isIpc || isBns
        ? [
            {
              ipc: isIpc ? section.section_id : eq?.section_id ?? section.section_id,
              bns: isBns ? section.section_id : eq?.section_id ?? null,
              title: section.title,
              score: 1,
              above_threshold: true,
            },
          ]
        : [],
    warnings: [],
    data_as_of: BASE_MOCK_QUERY.data_as_of,
    latency_ms: 185,
  };
}

export async function postQuery(payload: QueryRequest): Promise<QueryResponse> {
  if (USE_MOCKS) {
    await delay(600);
    const trimmed = payload.query.trim();
    if (trimmed.length < 10 || trimmed.length > 5000) {
      throw new ApiError(
        'INVALID_INPUT',
        'Query must be between 10 and 5,000 characters.',
        400,
      );
    }
    if (trimmed.toLowerCase().includes('__timeout__')) {
      throw new ApiError(
        'AI_TIMEOUT',
        'The AI research pipeline timed out after 25 seconds. Please try again.',
        504,
      );
    }

    const queryId = `q_${Math.random().toString(16).slice(2, 8)}`;
    const lookupSection = detectMockLookup(trimmed);
    let response: QueryResponse;
    if (lookupSection) {
      response = buildMockLookup(queryId, lookupSection);
    } else {
      const fixture = MOCK_RESEARCH_FIXTURES[pickMockFixture(trimmed)];
      response = {
        ...fixture,
        query_id: queryId,
        similar_cases: fixture.similar_cases.slice(0, payload.top_k_cases ?? 5),
      };
    }

    mockQueryStore.set(queryId, response);
    saveMockQueries(mockQueryStore);
    saveMockHistory([
      {
        query_id: queryId,
        query: trimmed,
        route: response.route,
        created_at: new Date().toISOString(),
      },
      ...loadMockHistory(),
    ]);
    return response;
  }

  try {
    const { data } = await http.post<QueryResponse>('/api/query', payload, {
      timeout: LONG_TIMEOUT_MS,
    });
    return data;
  } catch (err) {
    throw toApiError(err);
  }
}

/**
 * A saved result by query ID (`GET /api/history/{query_id}`). Throws a 404
 * ApiError when the backend no longer has it.
 */
export async function getSavedQuery(queryId: string): Promise<QueryResponse> {
  if (USE_MOCKS) {
    await delay(300);
    const hit = mockQueryStore.get(queryId);
    if (!hit) {
      throw new ApiError('NOT_FOUND', `Query "${queryId}" was not found.`, 404);
    }
    return hit;
  }

  try {
    const { data } = await http.get<QueryResponse>(`/api/history/${encodeURIComponent(queryId)}`);
    return data;
  } catch (err) {
    throw toApiError(err);
  }
}

export async function uploadFile(file: File): Promise<UploadResponse> {
  if (USE_MOCKS) {
    await delay(600);
    const maxBytes = 10 * 1024 * 1024;
    if (file.size > maxBytes) {
      throw new ApiError('FILE_TOO_LARGE', 'Files must be 10 MB or smaller.', 413);
    }
    const ext = file.name.split('.').pop()?.toLowerCase() || '';
    if (!['pdf', 'docx', 'txt'].includes(ext)) {
      throw new ApiError(
        'UNSUPPORTED_TYPE',
        'Unsupported file type. Upload a PDF, DOCX, or TXT file.',
        415,
      );
    }

    // Page counts follow the length of the text returned (about 3,000 characters a page).
    const pagesFor = (text: string) => Math.max(1, Math.ceil(text.length / 3000));

    if (ext === 'txt') {
      const rawText = await file.text();
      const cleaned = rawText.replace(/\s+/g, ' ').trim();
      const truncated = cleaned.length > 20000;
      const text = truncated ? cleaned.slice(0, 20000) : cleaned;
      return { filename: file.name, file_type: 'txt', pages: pagesFor(text), text, truncated };
    }

    return {
      ...BASE_MOCK_UPLOAD,
      filename: file.name,
      file_type: ext,
      pages: pagesFor(BASE_MOCK_UPLOAD.text),
    };
  }

  try {
    const formData = new FormData();
    formData.append('file', file);
    const { data } = await http.post<UploadResponse>('/api/upload', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
      timeout: LONG_TIMEOUT_MS,
    });
    return data;
  } catch (err) {
    throw toApiError(err);
  }
}

export async function transcribeAudio(
  audioBlob: Blob,
  filename = 'recording.webm',
): Promise<TranscribeResponse> {
  if (USE_MOCKS) {
    await delay(600);
    if (audioBlob.size > 10 * 1024 * 1024) {
      throw new ApiError('FILE_TOO_LARGE', 'Audio files must be 10 MB or smaller.', 413);
    }
    return BASE_MOCK_TRANSCRIBE;
  }

  try {
    const formData = new FormData();
    formData.append('audio', audioBlob, filename);
    const { data } = await http.post<TranscribeResponse>('/api/transcribe', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
      timeout: LONG_TIMEOUT_MS,
    });
    return data;
  } catch (err) {
    throw toApiError(err);
  }
}

export async function getSection(sectionId: string): Promise<SectionDetail> {
  if (USE_MOCKS) {
    await delay(400);
    const found = findMockSection(sectionId);
    if (!found) {
      throw new ApiError(
        'NOT_FOUND',
        `Section "${sectionId}" was not found in the statutory index.`,
        404,
      );
    }
    return found;
  }

  try {
    const { data } = await http.get<SectionDetail>(
      `/api/sections/${encodeURIComponent(sectionId)}`,
    );
    return data;
  } catch (err) {
    throw toApiError(err);
  }
}

export async function searchSections(
  q: string,
  law?: LawCode | '',
): Promise<SectionSearchResponse> {
  if (USE_MOCKS) {
    await delay(300);
    const term = q.trim().toLowerCase();
    // "IPC 302", "ipc302" and "IPC-302" all match IPC-302.
    const canonical = parseSectionId(q)?.toLowerCase();
    const results = MOCK_SECTIONS_CATALOG.filter((item) => {
      const matchesLaw = !law || item.law.toLowerCase() === law.toLowerCase();
      const matchesQuery =
        !term ||
        (canonical !== undefined && item.section_id.toLowerCase().startsWith(canonical)) ||
        item.section_id.toLowerCase().includes(term) ||
        item.number.toLowerCase().includes(term) ||
        item.title.toLowerCase().includes(term) ||
        item.equivalents.some((eq) => eq.section_id.toLowerCase().includes(term));
      return matchesLaw && matchesQuery;
    })
      .slice(0, 20)
      .map(({ text: _text, ...rest }) => rest);

    return { results };
  }

  try {
    const { data } = await http.get<SectionSearchResponse>('/api/sections/search', {
      params: { q, ...(law ? { law } : {}) },
    });
    return data;
  } catch (err) {
    throw toApiError(err);
  }
}

export async function getCase(caseId: string): Promise<CaseDetail> {
  if (USE_MOCKS) {
    await delay(500);
    const found = MOCK_CASES_CATALOG[caseId];
    if (!found) {
      throw new ApiError('NOT_FOUND', `Judgment "${caseId}" was not found.`, 404);
    }
    return found;
  }

  try {
    const { data } = await http.get<CaseDetail>(`/api/cases/${encodeURIComponent(caseId)}`);
    return data;
  } catch (err) {
    throw toApiError(err);
  }
}

export async function getStats(params: StatsParams = {}): Promise<StatsResponse> {
  if (USE_MOCKS) {
    await delay(450);
    const groupBy = params.group_by || 'year';
    const yearFrom = params.year_from ?? 2023;
    const yearTo = params.year_to ?? 2025;
    const section = params.section?.trim() || undefined;
    const outcome = params.outcome?.trim() || undefined;

    if (yearFrom > yearTo) {
      return {
        filters: { section, year_from: yearFrom, year_to: yearTo, outcome },
        group_by: groupBy,
        rows: [],
        total: 0,
      };
    }

    // Scale factor if filtering by section or outcome so dashboard feels genuinely responsive
    let factor = 1;
    if (section && section.toUpperCase() !== 'IPC-302') factor *= 0.65;
    if (section && section.toUpperCase().includes('999')) factor = 0;
    if (outcome) factor *= 0.45;

    if (factor === 0) {
      return {
        filters: { section, year_from: yearFrom, year_to: yearTo, outcome },
        group_by: groupBy,
        rows: [],
        total: 0,
      };
    }

    if (groupBy === 'year') {
      const baseYears = [
        { label: '2021', count: 29 },
        { label: '2022', count: 34 },
        ...BASE_MOCK_STATS.rows,
      ];
      const rows = baseYears
        .filter((r) => Number(r.label) >= yearFrom && Number(r.label) <= yearTo)
        .map((r) => ({ label: r.label, count: Math.max(1, Math.round(r.count * factor)) }));
      return {
        filters: { section, year_from: yearFrom, year_to: yearTo, outcome },
        group_by: 'year',
        rows,
        total: rows.reduce((sum, r) => sum + r.count, 0),
      };
    }

    if (groupBy === 'outcome') {
      const outcomeCounts: Record<Outcome, number> = {
        'Appeal allowed': 39,
        'Appeal dismissed': 72,
        'Partly allowed': 14,
        'Disposed of': 19,
        Unknown: 6,
      };
      const allOutcomes = OUTCOMES.map((label) => ({ label, count: outcomeCounts[label] }));
      const filtered = outcome
        ? allOutcomes.filter((o) => o.label.toLowerCase() === outcome.toLowerCase())
        : allOutcomes;
      const rows = filtered.map((r) => ({
        label: r.label,
        count: Math.max(1, Math.round(r.count * (section ? 0.85 : 1))),
      }));
      return {
        filters: { section, year_from: yearFrom, year_to: yearTo, outcome },
        group_by: 'outcome',
        rows,
        total: rows.reduce((sum, r) => sum + r.count, 0),
      };
    }

    const topSections = [
      { label: 'IPC-302', count: 136 },
      { label: 'IPC-498A', count: 88 },
      { label: 'IPC-304B', count: 57 },
      { label: 'IPC-34', count: 98 },
      { label: 'IPC-420', count: 84 },
      { label: 'Constitution-21', count: 79 },
      { label: 'IPC-304', count: 61 },
      { label: 'CrPC-41', count: 52 },
      { label: 'IEA-27', count: 47 },
      { label: 'BNS-103(1)', count: 38 },
      { label: 'IPC-324', count: 31 },
      { label: 'BNS-318(4)', count: 24 },
    ];
    const rows = (
      section
        ? topSections.filter((s) => s.label.toLowerCase() === (parseSectionId(section) ?? section).toLowerCase())
        : topSections
    )
      .slice(0, 10)
      .map((r) => ({ label: r.label, count: Math.max(1, Math.round(r.count * (outcome ? 0.45 : 1))) }));

    return {
      filters: { section, year_from: yearFrom, year_to: yearTo, outcome },
      group_by: 'section',
      rows,
      total: rows.reduce((sum, r) => sum + r.count, 0),
    };
  }

  try {
    const { data } = await http.get<StatsResponse>('/api/stats', { params });
    return data;
  } catch (err) {
    throw toApiError(err);
  }
}

export async function getHistory(): Promise<HistoryResponse> {
  if (USE_MOCKS) {
    await delay(350);
    return { items: loadMockHistory() };
  }

  try {
    const { data } = await http.get<HistoryResponse>('/api/history');
    return data;
  } catch (err) {
    throw toApiError(err);
  }
}

export async function deleteHistoryItem(queryId: string): Promise<void> {
  if (USE_MOCKS) {
    await delay(300);
    saveMockHistory(loadMockHistory().filter((item) => item.query_id !== queryId));
    return;
  }

  try {
    await http.delete(`/api/history/${encodeURIComponent(queryId)}`);
  } catch (err) {
    throw toApiError(err);
  }
}

export async function getHealth(): Promise<HealthResponse> {
  if (USE_MOCKS) {
    await delay(200);
    return BASE_MOCK_HEALTH;
  }

  try {
    const { data } = await http.get<HealthResponse>('/api/health');
    return data;
  } catch (err) {
    throw toApiError(err);
  }
}

// ---------------------------------------------------------------------------
// Auth
// ---------------------------------------------------------------------------

const MOCK_PROFILES_STORAGE_KEY = 'nyayasetu_mock_profiles';
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function loadMockProfiles(): Record<string, AuthUser> {
  try {
    const raw = localStorage.getItem(MOCK_PROFILES_STORAGE_KEY);
    return raw ? (JSON.parse(raw) as Record<string, AuthUser>) : {};
  } catch {
    return {};
  }
}

function saveMockProfile(user: AuthUser) {
  try {
    const profiles = loadMockProfiles();
    profiles[user.email] = user;
    localStorage.setItem(MOCK_PROFILES_STORAGE_KEY, JSON.stringify(profiles));
  } catch {
    // Ignore storage issues
  }
}

/** "priya.nair@example.com" -> "Priya Nair" (mock login only, when no name was typed). */
function nameFromEmail(email: string): string {
  const local = email.split('@')[0] ?? '';
  const words = local.split(/[._\-+]+/).filter(Boolean);
  if (words.length === 0) return email;
  return words.map((w) => w.charAt(0).toUpperCase() + w.slice(1)).join(' ');
}

function mockToken(): string {
  return `mock.${Date.now().toString(36)}.${Math.random().toString(36).slice(2, 10)}`;
}

function validateCredentials(email: string, password: string): void {
  if (!EMAIL_PATTERN.test(email)) {
    throw new ApiError('INVALID_INPUT', 'Please enter a valid email address.', 400);
  }
  if (!password) {
    throw new ApiError('INVALID_INPUT', 'Please enter your password.', 400);
  }
}

export async function signup(payload: SignupRequest): Promise<AuthResponse> {
  if (USE_MOCKS) {
    await delay(400);
    const name = payload.name.trim();
    const email = payload.email.trim().toLowerCase();
    if (name.length < 2) {
      throw new ApiError('INVALID_INPUT', 'Please enter your name (at least 2 characters).', 400);
    }
    validateCredentials(email, payload.password);
    const user: AuthUser = {
      id: `usr_${Math.random().toString(16).slice(2, 10)}`,
      name,
      email,
      created_at: new Date().toISOString(),
    };
    saveMockProfile(user);
    return { token: mockToken(), user };
  }

  try {
    const { data } = await http.post<AuthResponse>('/api/auth/signup', payload);
    return data;
  } catch (err) {
    throw toApiError(err);
  }
}

export async function login(payload: LoginRequest): Promise<AuthResponse> {
  if (USE_MOCKS) {
    await delay(400);
    const email = payload.email.trim().toLowerCase();
    validateCredentials(email, payload.password);
    // Mock mode has no passwords: any email signs in. Reuse the name from an
    // earlier mock sign-up on this browser, if there was one.
    const user: AuthUser = loadMockProfiles()[email] ?? {
      id: `usr_${Math.random().toString(16).slice(2, 10)}`,
      name: nameFromEmail(email),
      email,
      created_at: new Date().toISOString(),
    };
    saveMockProfile(user);
    return { token: mockToken(), user };
  }

  try {
    const { data } = await http.post<AuthResponse>('/api/auth/login', payload);
    return data;
  } catch (err) {
    throw toApiError(err);
  }
}

export async function getCurrentUser(): Promise<MeResponse> {
  if (USE_MOCKS) {
    const user = getStoredUser();
    if (!user) throw new ApiError('UNAUTHORIZED', 'Please sign in.', 401);
    return { user };
  }

  try {
    const { data } = await http.get<MeResponse>('/api/auth/me');
    return data;
  } catch (err) {
    throw toApiError(err);
  }
}

export async function logout(): Promise<void> {
  if (USE_MOCKS) return;

  try {
    await http.post('/api/auth/logout');
  } catch (err) {
    throw toApiError(err);
  }
}

// ---------------------------------------------------------------------------
// Judgments citing a section
// ---------------------------------------------------------------------------

export interface CitingCasesResult {
  /** The requested sections plus their mapped equivalents, e.g. IPC-302 and BNS-103(1). */
  sections: string[];
  cases: SimilarCase[];
}

/**
 * Judgments whose cited sections include any of `sectionIds` or their mapped
 * equivalents. There is no contract endpoint that lists cases by section, so
 * outside mock mode this asks /api/query for the closest judgments and keeps
 * only those that cite one of the sections; the answer text is not used.
 */
export async function getCitingCases(sectionIds: string[]): Promise<CitingCasesResult> {
  const expanded: string[] = [...sectionIds];
  for (const id of sectionIds) {
    try {
      const detail = await getSection(id);
      expanded.push(detail.section_id, ...detail.equivalents.map((eq) => eq.section_id));
    } catch (err) {
      if (!isNotFoundError(err)) throw err;
    }
  }
  const sections = expanded.filter(
    (id, idx) => expanded.findIndex((other) => other.toLowerCase() === id.toLowerCase()) === idx,
  );
  const cites = (caseSections: string[]) =>
    caseSections.some((cs) => sections.some((id) => sectionsMatch(cs, id)));

  if (USE_MOCKS) {
    const cases = Object.values(MOCK_CASES_CATALOG)
      .filter((c) => cites(c.sections))
      .sort((a, b) => b.date.localeCompare(a.date))
      .map((c) => ({
        case_id: c.case_id,
        title: c.title,
        year: c.year,
        outcome: c.outcome,
        score: 1,
        snippet: c.paragraphs[0]?.text ?? '',
        sections: c.sections,
      }));
    return { sections, cases };
  }

  const res = await postQuery({
    query: `Find judgments citing ${sections.map(formatSectionId).join(' or ')}`,
    top_k_cases: 10,
  });
  return { sections, cases: res.similar_cases.filter((c) => cites(c.sections)) };
}
