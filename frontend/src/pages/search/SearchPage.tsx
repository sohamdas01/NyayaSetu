import React, { useEffect, useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import {
  FileText,
  Mic,
  Search,
  Sparkles,
  Square,
  Upload,
  X,
} from 'lucide-react';
import { ApiError, postQuery, transcribeAudio, uploadFile } from '@/api/client';
import {
  Badge,
  Button,
  Card,
  Disclaimer,
  ErrorBanner,
  PageHeader,
} from '@/components';
import { ResearchLoadingState } from '@/pages/results/ResearchLoadingState';

const EXAMPLE_QUERIES = [
  {
    label: 'Land dispute stabbing',
    text: 'Accused attacked the victim with a knife after a land dispute; victim died in hospital two days later.',
  },
  {
    label: 'Property cheating & forgery',
    text: 'My client was arrested for cheating in a property sale where advance consideration was taken on a forged title deed.',
  },
  {
    label: 'Fast lookup: IPC 302',
    text: 'What is IPC 302?',
  },
];

const MAX_FILE_SIZE_BYTES = 10 * 1024 * 1024;
const MAX_RECORDING_SEC = 120;
const ALLOWED_EXTENSIONS = ['pdf', 'docx', 'txt'];

function formatTimer(sec: number): string {
  const m = Math.floor(sec / 60)
    .toString()
    .padStart(2, '0');
  const s = (sec % 60).toString().padStart(2, '0');
  return `${m}:${s}`;
}

export const SearchPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const initialQuery = searchParams.get('q') || '';
  const [queryText, setQueryText] = useState(initialQuery);
  const [clientError, setClientError] = useState<ApiError | Error | string | null>(null);
  const [uploadedMeta, setUploadedMeta] = useState<{
    filename: string;
    pages: number;
    truncated: boolean;
  } | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  const [isRecording, setIsRecording] = useState(false);
  const [recordingSec, setRecordingSec] = useState(0);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<number | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    const qParam = searchParams.get('q');
    if (qParam) {
      setQueryText(qParam);
    }
  }, [searchParams]);

  useEffect(() => {
    return () => {
      if (timerRef.current) window.clearInterval(timerRef.current);
      if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
        mediaRecorderRef.current.stop();
      }
    };
  }, []);

  const uploadMutation = useMutation({
    mutationFn: uploadFile,
    onSuccess: (res) => {
      setClientError(null);
      setQueryText(res.text);
      setUploadedMeta({
        filename: res.filename,
        pages: res.pages,
        truncated: res.truncated,
      });
    },
    onError: (err: Error) => {
      setClientError(err);
    },
  });

  const transcribeMutation = useMutation({
    mutationFn: (blob: Blob) => transcribeAudio(blob),
    onSuccess: (res) => {
      setClientError(null);
      setQueryText((prev) => (prev.trim() ? `${prev.trim()} ${res.text}` : res.text));
    },
    onError: (err: Error) => {
      setClientError(err);
    },
  });

  const queryMutation = useMutation({
    mutationFn: (q: string) => postQuery({ query: q, top_k_cases: 5 }),
    onSuccess: (data, variables) => {
      setClientError(null);
      queryClient.setQueryData(['query', data.query_id], data);
      try {
        sessionStorage.setItem(`nyayasetu_query_${data.query_id}`, variables);
      } catch {
        // Ignore storage quota issues
      }
      navigate(`/results/${data.query_id}`);
    },
    onError: (err: Error) => {
      setClientError(err);
    },
  });

  const handleFile = (file: File) => {
    setClientError(null);
    const ext = file.name.split('.').pop()?.toLowerCase() || '';
    if (!ALLOWED_EXTENSIONS.includes(ext)) {
      setClientError(
        new ApiError(
          'UNSUPPORTED_TYPE',
          'Unsupported file type. Please upload a PDF, DOCX, or TXT file.',
          415,
        ),
      );
      return;
    }
    if (file.size > MAX_FILE_SIZE_BYTES) {
      setClientError(
        new ApiError('FILE_TOO_LARGE', 'Files must be 10 MB or smaller.', 413),
      );
      return;
    }
    uploadMutation.mutate(file);
  };

  const stopRecording = () => {
    if (timerRef.current) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      mediaRecorderRef.current.stop();
    }
    setIsRecording(false);
  };

  const startRecording = async () => {
    setClientError(null);
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') {
      setClientError(
        'Voice recording is not supported in this browser. Please type or upload a file instead.',
      );
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mimeType = MediaRecorder.isTypeSupported('audio/webm')
        ? 'audio/webm'
        : undefined;
      const recorder = mimeType
        ? new MediaRecorder(stream, { mimeType })
        : new MediaRecorder(stream);

      chunksRef.current = [];
      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) chunksRef.current.push(e.data);
      };
      recorder.onstop = () => {
        stream.getTracks().forEach((track) => track.stop());
        const blob = new Blob(chunksRef.current, { type: mimeType || 'audio/webm' });
        if (blob.size > 0) {
          transcribeMutation.mutate(blob);
        }
      };

      mediaRecorderRef.current = recorder;
      recorder.start();
      setIsRecording(true);
      setRecordingSec(0);

      timerRef.current = window.setInterval(() => {
        setRecordingSec((prev) => {
          const next = prev + 1;
          if (next >= MAX_RECORDING_SEC) {
            stopRecording();
          }
          return next;
        });
      }, 1000);
    } catch {
      setClientError(
        'Microphone access was denied or unavailable. Allow microphone permission to dictate facts.',
      );
    }
  };

  const trimmedLength = queryText.trim().length;
  const isLengthValid = trimmedLength >= 10 && trimmedLength <= 5000;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setClientError(null);
    if (!isLengthValid) {
      setClientError(
        new ApiError(
          'INVALID_INPUT',
          'Please enter between 10 and 5,000 characters to run a legal research query.',
          400,
        ),
      );
      return;
    }
    queryMutation.mutate(queryText.trim());
  };

  if (queryMutation.isPending) {
    return (
      <div className="space-y-6">
        <PageHeader
          title="Analyzing your legal query"
          subtitle="Running hybrid Supreme Court retrieval, section prediction, and citation verification."
        />
        <ResearchLoadingState />
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <PageHeader
        title="Legal Research & Fact Analysis"
        subtitle="Describe case facts in English, upload a FIR/judgment document, or dictate via voice to find Supreme Court precedents and IPC↔BNS sections."
      />

      {clientError && (
        <ErrorBanner
          error={clientError}
          onRetry={
            clientError instanceof ApiError && clientError.code === 'AI_TIMEOUT'
              ? () => queryMutation.mutate(queryText.trim())
              : undefined
          }
        />
      )}

      <Card padding="lg">
        <form onSubmit={handleSubmit} className="space-y-5">
          {/* Example Query Chips */}
          <div className="space-y-2">
            <div className="flex items-center gap-1.5 text-xs font-medium text-slate-600 dark:text-slate-400">
              <Sparkles className="h-3.5 w-3.5 text-brass-600 dark:text-brass-400" aria-hidden="true" />
              <span>Try an example query:</span>
            </div>
            <div className="flex flex-wrap gap-2">
              {EXAMPLE_QUERIES.map((example) => (
                <button
                  key={example.label}
                  type="button"
                  onClick={() => {
                    setClientError(null);
                    setUploadedMeta(null);
                    setQueryText(example.text);
                  }}
                  className="text-xs px-3 py-1.5 rounded-full border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-brand-50 dark:hover:bg-brand-900/40 hover:border-brand-200 dark:hover:border-brand-600 hover:text-brand-800 dark:hover:text-brand-200 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500"
                >
                  {example.label}
                </button>
              ))}
            </div>
          </div>

          {/* Main Query Textarea */}
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <label
                htmlFor="research-query"
                className="text-sm font-semibold text-slate-800 dark:text-slate-200"
              >
                Case facts or section question (English)
              </label>
              <span
                className={`text-xs font-mono tabular-nums ${
                  trimmedLength > 5000
                    ? 'text-rose-600 dark:text-rose-400 font-semibold'
                    : trimmedLength > 0 && trimmedLength < 10
                      ? 'text-amber-600 dark:text-amber-400'
                      : 'text-slate-500 dark:text-slate-400'
                }`}
              >
                {queryText.length.toLocaleString()} / 5,000 chars
              </span>
            </div>

            <textarea
              id="research-query"
              rows={7}
              value={queryText}
              onChange={(e) => setQueryText(e.target.value)}
              placeholder="Example: Accused attacked the victim with a knife after a boundary dispute over agricultural land. The victim was admitted to hospital and died two days later..."
              className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-4 py-3 text-sm sm:text-base text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:border-brand-600 focus:outline-none focus:ring-2 focus:ring-brand-500/20"
            />

            {uploadedMeta && (
              <div className="flex flex-wrap items-center gap-2 text-xs text-slate-600 dark:text-slate-400 pt-1">
                <Badge variant="brand">
                  <FileText className="h-3 w-3 mr-1" aria-hidden="true" />
                  {uploadedMeta.filename} ({uploadedMeta.pages}{' '}
                  {uploadedMeta.pages === 1 ? 'page' : 'pages'})
                </Badge>
                {uploadedMeta.truncated && (
                  <span className="text-amber-700 dark:text-amber-400 font-medium">
                    Note: extracted text was shortened to 20,000 characters.
                  </span>
                )}
                <button
                  type="button"
                  onClick={() => {
                    setUploadedMeta(null);
                    setQueryText('');
                  }}
                  className="inline-flex items-center gap-1 text-slate-500 hover:text-slate-800 dark:hover:text-slate-200"
                >
                  <X className="h-3 w-3" aria-hidden="true" /> Clear
                </button>
              </div>
            )}
          </div>

          {/* File & Voice Input Toolbar */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {/* File Drop Zone */}
            <div
              onDragOver={(e) => {
                e.preventDefault();
                setIsDragging(true);
              }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={(e) => {
                e.preventDefault();
                setIsDragging(false);
                const file = e.dataTransfer.files?.[0];
                if (file) handleFile(file);
              }}
              className={`rounded-xl border-2 border-dashed p-3.5 transition-colors flex items-center justify-between gap-3 ${
                isDragging
                  ? 'border-brand-500 bg-brand-50 dark:bg-brand-900/30'
                  : 'border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800/50 hover:border-slate-300 dark:hover:border-slate-600'
              }`}
            >
              <div className="min-w-0">
                <p className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                  Upload document
                </p>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                  PDF, DOCX, or TXT · max 10 MB
                </p>
              </div>
              <input
                ref={fileInputRef}
                type="file"
                accept=".pdf,.docx,.txt"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) handleFile(file);
                  e.target.value = '';
                }}
              />
              <Button
                variant="secondary"
                size="sm"
                loading={uploadMutation.isPending}
                onClick={() => fileInputRef.current?.click()}
                leftIcon={<Upload className="h-3.5 w-3.5" />}
              >
                Choose file
              </Button>
            </div>

            {/* Voice Recorder */}
            <div className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800/50 p-3.5 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                  {isRecording ? 'Recording English audio…' : 'Dictate case facts'}
                </p>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 font-mono">
                  {isRecording
                    ? `${formatTimer(recordingSec)} / 02:00`
                    : 'Up to 2 minutes · English'}
                </p>
              </div>

              {isRecording ? (
                <Button
                  variant="danger"
                  size="sm"
                  onClick={stopRecording}
                  leftIcon={<Square className="h-3.5 w-3.5 fill-current" />}
                >
                  Stop
                </Button>
              ) : (
                <Button
                  variant="secondary"
                  size="sm"
                  loading={transcribeMutation.isPending}
                  onClick={startRecording}
                  leftIcon={<Mic className="h-3.5 w-3.5" />}
                >
                  Record
                </Button>
              )}
            </div>
          </div>

          {/* Submit Row */}
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pt-2 border-t border-slate-100 dark:border-slate-800">
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Uploaded files and audio are processed in memory and never stored.
            </p>
            <Button
              type="submit"
              variant="primary"
              size="lg"
              disabled={!isLengthValid || uploadMutation.isPending || transcribeMutation.isPending}
              leftIcon={<Search className="h-4 w-4" />}
              className="w-full sm:w-auto"
            >
              Research Precedents
            </Button>
          </div>
        </form>
      </Card>

      <Disclaimer />
    </div>
  );
};
