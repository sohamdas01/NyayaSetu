import axios from 'axios';
import type {
  ApiErrorBody,
  CaseDetail,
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
  MOCK_SECTIONS_CATALOG,
} from './mockData';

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

export const USE_MOCKS = import.meta.env.VITE_USE_MOCKS === 'true';
const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000';

const http = axios.create({
  baseURL: API_BASE_URL,
  timeout: 30000,
});

function toApiError(err: unknown): ApiError {
  if (err instanceof ApiError) return err;
  if (axios.isAxiosError(err)) {
    const data = err.response?.data as Partial<ApiErrorBody> | undefined;
    if (data?.error?.code && data?.error?.message) {
      return new ApiError(data.error.code, data.error.message, err.response?.status);
    }
    if (err.code === 'ECONNABORTED' || err.response?.status === 504) {
      return new ApiError('AI_TIMEOUT', 'The request timed out. Please try again.', 504);
    }
    return new ApiError(
      'NETWORK_ERROR',
      err.message || 'Unable to reach the NyayaSetu server.',
      err.response?.status,
    );
  }
  return new ApiError('INTERNAL', 'An unexpected error occurred.');
}

const delay = (ms = 600) => new Promise((resolve) => setTimeout(resolve, ms));

const MOCK_HISTORY_STORAGE_KEY = 'nyayasetu_mock_history';
const MOCK_QUERIES_STORAGE_KEY = 'nyayasetu_mock_queries';

const INITIAL_QUERY_ENTRIES: Array<[string, QueryResponse]> = [
  ['q_8f3a21', BASE_MOCK_QUERY],
  [
    'q_4c91e0',
    {
      query_id: 'q_4c91e0',
      route: 'lookup',
      answer:
        'Section 302 IPC (repealed; now Section 103(1) BNS): Whoever commits murder shall be punished with death, or imprisonment for life, and shall also be liable to fine [S1]. Its corresponding provision under the Bharatiya Nyaya Sanhita, 2023 is BNS 103(1) [S2].',
      citations: [
        {
          ref: 'S1',
          type: 'section',
          id: 'IPC-302',
          title: 'Punishment for murder (IPC)',
          verified: true,
        },
        {
          ref: 'S2',
          type: 'section',
          id: 'BNS-103(1)',
          title: 'Punishment for murder (BNS)',
          verified: true,
        },
      ],
      similar_cases: [],
      possible_sections: [
        {
          ipc: 'IPC-302',
          bns: 'BNS-103(1)',
          title: 'Punishment for murder',
          score: 1,
          above_threshold: true,
        },
      ],
      warnings: [],
      data_as_of: BASE_MOCK_QUERY.data_as_of,
      latency_ms: 140,
    },
  ],
  [
    'q_1b7d09',
    {
      ...BASE_MOCK_QUERY,
      query_id: 'q_1b7d09',
      answer:
        'Dishonestly inducing delivery of property on the basis of a forged title deed attracts cheating under BNS 318(4) (formerly IPC 420) [S1]. When evaluating bail or quashing, courts distinguish mere civil breach of contract from fraudulent intention at the inception [C1].',
      citations: [
        {
          ref: 'S1',
          type: 'section',
          id: 'IPC-420',
          title: 'Cheating and dishonestly inducing delivery of property',
          verified: true,
        },
        {
          ref: 'C1',
          type: 'case',
          id: 'SC-2024-1532',
          title: 'State of X v. Y',
          verified: true,
        },
      ],
      possible_sections: [
        {
          ipc: 'IPC-420',
          bns: 'BNS-318(4)',
          title: 'Cheating and dishonestly inducing delivery of property',
          score: 0.93,
          above_threshold: true,
        },
        {
          ipc: 'IPC-34',
          bns: 'BNS-3(5)',
          title: 'Acts done by several persons in furtherance of common intention',
          score: 0.48,
          above_threshold: false,
        },
      ],
    },
  ],
];

function loadMockHistory(): HistoryItem[] {
  try {
    const raw = localStorage.getItem(MOCK_HISTORY_STORAGE_KEY);
    if (raw) return JSON.parse(raw) as HistoryItem[];
  } catch {
    // Ignore storage issues
  }
  return [...INITIAL_MOCK_HISTORY];
}

function saveMockHistory(items: HistoryItem[]) {
  try {
    localStorage.setItem(MOCK_HISTORY_STORAGE_KEY, JSON.stringify(items));
  } catch {
    // Ignore storage issues
  }
}

function loadMockQueries(): Map<string, QueryResponse> {
  const map = new Map<string, QueryResponse>(INITIAL_QUERY_ENTRIES);
  try {
    const raw = localStorage.getItem(MOCK_QUERIES_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Record<string, QueryResponse>;
      Object.entries(parsed).forEach(([k, v]) => map.set(k, v));
    }
  } catch {
    // Ignore storage issues
  }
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

// Persistent mock stores so History, Results, and Deletes survive refreshes
let mockHistoryStore: HistoryItem[] = loadMockHistory();
const mockQueryStore = loadMockQueries();

function normalizeSectionToken(raw: string): string {
  return raw.trim().toLowerCase().replace(/\s+/g, '').replace(/_/g, '-');
}

function findMockSection(rawId: string): SectionDetail | undefined {
  const norm = normalizeSectionToken(rawId);
  return MOCK_SECTIONS_CATALOG.find(
    (s) =>
      normalizeSectionToken(s.section_id) === norm ||
      normalizeSectionToken(`${s.law}${s.number}`) === norm,
  );
}

function isLookupStyleQuery(text: string): SectionDetail | undefined {
  const trimmed = text.trim();
  if (/\band\b/i.test(trimmed)) return undefined;
  const words = trimmed.split(/\s+/);
  if (words.length >= 12) return undefined;
  const match = trimmed.match(
    /\b(IPC|BNS|CrPC|BNSS|IEA|BSA|Constitution|Article|Section)\s*[-:]?\s*(\d+(?:\(\d+\))?)/i,
  );
  if (!match) return undefined;
  const prefix = match[1].toLowerCase() === 'article' ? 'Constitution' : match[1];
  const candidate = prefix.toLowerCase() === 'section' ? `IPC-${match[2]}` : `${prefix}-${match[2]}`;
  return findMockSection(candidate);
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

    const lookupMatch = isLookupStyleQuery(trimmed);
    const queryId = `q_${Math.random().toString(16).slice(2, 8)}`;

    let response: QueryResponse;
    if (lookupMatch) {
      const eq = lookupMatch.equivalents[0];
      response = {
        query_id: queryId,
        route: 'lookup',
        answer: `${lookupMatch.law} Section ${lookupMatch.number} — "${lookupMatch.title}": ${lookupMatch.text} [S1]${
          eq ? ` Its mapped equivalent is ${eq.section_id} (${eq.title}) [S2].` : ''
        }`,
        citations: [
          {
            ref: 'S1',
            type: 'section',
            id: lookupMatch.section_id,
            title: lookupMatch.title,
            verified: true,
          },
          ...(eq
            ? [
                {
                  ref: 'S2' as const,
                  type: 'section' as const,
                  id: eq.section_id,
                  title: eq.title,
                  verified: true,
                },
              ]
            : []),
        ],
        similar_cases: BASE_MOCK_QUERY.similar_cases.slice(0, 2),
        possible_sections: [
          {
            ipc: lookupMatch.law === 'IPC' ? lookupMatch.section_id : eq?.section_id || lookupMatch.section_id,
            bns: lookupMatch.law === 'BNS' ? lookupMatch.section_id : eq?.section_id || null,
            title: lookupMatch.title,
            score: 1,
            above_threshold: true,
          },
        ],
        warnings: [],
        data_as_of: BASE_MOCK_QUERY.data_as_of,
        latency_ms: 185,
      };
    } else {
      response = {
        ...BASE_MOCK_QUERY,
        query_id: queryId,
        similar_cases: BASE_MOCK_QUERY.similar_cases.slice(0, payload.top_k_cases ?? 5),
      };
    }

    mockQueryStore.set(queryId, response);
    saveMockQueries(mockQueryStore);
    mockHistoryStore = [
      {
        query_id: queryId,
        query: trimmed,
        route: response.route,
        created_at: new Date().toISOString(),
      },
      ...mockHistoryStore,
    ];
    saveMockHistory(mockHistoryStore);
    return response;
  }

  try {
    const { data } = await http.post<QueryResponse>('/api/query', payload);
    return data;
  } catch (err) {
    throw toApiError(err);
  }
}

export function getCachedMockQuery(queryId: string): QueryResponse | undefined {
  return mockQueryStore.get(queryId);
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

    if (ext === 'txt') {
      const rawText = await file.text();
      const cleaned = rawText.replace(/\s+/g, ' ').trim();
      const truncated = cleaned.length > 20000;
      return {
        filename: file.name,
        file_type: 'txt',
        pages: 1,
        text: truncated ? cleaned.slice(0, 20000) : cleaned,
        truncated,
      };
    }

    return {
      ...BASE_MOCK_UPLOAD,
      filename: file.name,
      file_type: ext,
    };
  }

  try {
    const formData = new FormData();
    formData.append('file', file);
    const { data } = await http.post<UploadResponse>('/api/upload', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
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
    const results = MOCK_SECTIONS_CATALOG.filter((item) => {
      const matchesLaw = !law || item.law.toLowerCase() === law.toLowerCase();
      const matchesQuery =
        !term ||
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
      const allOutcomes = [
        { label: 'Appeal dismissed', count: 72 },
        { label: 'Appeal allowed', count: 39 },
        { label: 'Disposed of', count: 19 },
        { label: 'Unknown', count: 6 },
      ];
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
      section ? topSections.filter((s) => s.label.toLowerCase() === section.toLowerCase()) : topSections
    ).map((r) => ({ label: r.label, count: Math.max(1, Math.round(r.count * (outcome ? 0.45 : 1))) }));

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
    return { items: [...mockHistoryStore] };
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
    mockHistoryStore = mockHistoryStore.filter((item) => item.query_id !== queryId);
    saveMockHistory(mockHistoryStore);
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
