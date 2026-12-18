import React, { useEffect, useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { FileText, Loader2, Mic, Search, Sparkles, Square, Upload, X } from 'lucide-react';
import { ApiError, postQuery, transcribeAudio, uploadFile } from '@/api/client';
import { Button, Card, ErrorBanner, PageHeader } from '@/components';
import { ResearchLoadingState } from '@/pages/results/ResearchLoadingState';
import { findAllSectionRefs } from '@/lib/sections';
import type { UploadResponse } from '@/types/api';

const EXAMPLE_KEYS = ['murder', 'dowry', 'cheating', 'theft', 'lookup'] as const;

const MIN_QUERY_CHARS = 10;
const MAX_QUERY_CHARS = 5000;
const MAX_FILE_SIZE_BYTES = 10 * 1024 * 1024;
const MAX_RECORDING_SEC = 120;
const ALLOWED_EXTENSIONS = ['pdf', 'docx', 'txt'];
const FILE_ERROR_CODES = ['UNSUPPORTED_TYPE', 'FILE_TOO_LARGE', 'INVALID_INPUT'];
const RETRYABLE_CODES = ['AI_TIMEOUT', 'NETWORK_ERROR', 'RATE_LIMITED', 'INTERNAL'];

type VoiceState = 'idle' | 'requesting' | 'recording';

interface PageError {
  error: ApiError | Error | string;
  title?: string;
  retry?: () => void;
}

/** 120 -> "2:00" */
function formatTimer(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = (sec % 60).toString().padStart(2, '0');
  return `${m}:${s}`;
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export const SearchPage: React.FC = () => {
  const { t } = useTranslation();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const [queryText, setQueryText] = useState(searchParams.get('q') || '');
  const [showValidation, setShowValidation] = useState(false);
  const [pageError, setPageError] = useState<PageError | null>(null);

  const [selectedFile, setSelectedFile] = useState<{ name: string; size: number } | null>(null);
  const [uploaded, setUploaded] = useState<UploadResponse | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const uploadSeqRef = useRef(0);

  const [voiceState, setVoiceState] = useState<VoiceState>('idle');
  const [secondsLeft, setSecondsLeft] = useState(MAX_RECORDING_SEC);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<number | null>(null);
  const mountedRef = useRef(true);

  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    const qParam = searchParams.get('q');
    if (qParam) setQueryText(qParam);
  }, [searchParams]);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      if (timerRef.current) window.clearInterval(timerRef.current);
      if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
        mediaRecorderRef.current.stop();
      }
    };
  }, []);

  const uploadMutation = useMutation({ mutationFn: uploadFile });

  const transcribeMutation = useMutation({
    mutationFn: (blob: Blob) => transcribeAudio(blob),
    onSuccess: (res) => {
      setPageError(null);
      setQueryText((prev) => (prev.trim() ? `${prev.trim()} ${res.text}` : res.text));
    },
    onError: (err: Error) => setPageError({ error: err }),
  });

  const queryMutation = useMutation({
    mutationFn: (q: string) => postQuery({ query: q, top_k_cases: 5 }),
    onSuccess: (data, variables) => {
      setPageError(null);
      queryClient.setQueryData(['query', data.query_id], data);
      try {
        sessionStorage.setItem(`nyayasetu_query_${data.query_id}`, variables);
      } catch {
        // Ignore storage quota issues
      }
      navigate(`/results/${data.query_id}`);
    },
    onError: (err: Error, variables) => {
      const retryable = err instanceof ApiError && RETRYABLE_CODES.includes(err.code);
      setPageError({
        error: err,
        retry: retryable ? () => queryMutation.mutate(variables) : undefined,
      });
    },
  });

  // ---------------------------------------------------------------- files

  const handleFile = (file: File) => {
    setPageError(null);
    const ext = file.name.split('.').pop()?.toLowerCase() || '';
    if (!ALLOWED_EXTENSIONS.includes(ext)) {
      setPageError({ error: t('search.upload.unsupported'), title: t('search.upload.invalidTitle') });
      return;
    }
    if (file.size > MAX_FILE_SIZE_BYTES) {
      setPageError({ error: t('search.upload.tooLarge'), title: t('search.upload.invalidTitle') });
      return;
    }

    const seq = ++uploadSeqRef.current;
    setSelectedFile({ name: file.name, size: file.size });
    setUploaded(null);
    uploadMutation.mutate(file, {
      onSuccess: (res) => {
        if (seq !== uploadSeqRef.current) return; // removed while uploading
        setUploaded(res);
        setQueryText(res.text);
      },
      onError: (err) => {
        if (seq !== uploadSeqRef.current) return;
        setSelectedFile(null);
        const isFileError = err instanceof ApiError && FILE_ERROR_CODES.includes(err.code);
        setPageError({
          error: err,
          title: isFileError ? t('search.upload.invalidTitle') : undefined,
          retry: isFileError ? undefined : () => handleFile(file),
        });
      },
    });
  };

  const removeFile = () => {
    uploadSeqRef.current += 1;
    uploadMutation.reset();
    if (uploaded) setQueryText('');
    setUploaded(null);
    setSelectedFile(null);
  };

  // ---------------------------------------------------------------- voice

  const stopRecording = () => {
    if (timerRef.current) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      mediaRecorderRef.current.stop();
    }
    setVoiceState('idle');
  };

  const startRecording = async () => {
    setPageError(null);
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') {
      setPageError({ error: t('search.voice.unsupported'), title: t('search.voice.errorTitle') });
      return;
    }

    setVoiceState('requesting');
    let stream: MediaStream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    } catch (err) {
      setVoiceState('idle');
      const name = err instanceof DOMException ? err.name : '';
      const message =
        name === 'NotAllowedError' || name === 'SecurityError'
          ? t('search.voice.denied')
          : name === 'NotFoundError'
            ? t('search.voice.notFound')
            : t('search.voice.failed');
      setPageError({ error: message, title: t('search.voice.errorTitle') });
      return;
    }

    if (!mountedRef.current) {
      stream.getTracks().forEach((track) => track.stop());
      return;
    }

    const mimeType = MediaRecorder.isTypeSupported('audio/webm') ? 'audio/webm' : undefined;
    const recorder = mimeType ? new MediaRecorder(stream, { mimeType }) : new MediaRecorder(stream);

    chunksRef.current = [];
    recorder.ondataavailable = (e) => {
      if (e.data.size > 0) chunksRef.current.push(e.data);
    };
    recorder.onstop = () => {
      stream.getTracks().forEach((track) => track.stop());
      const blob = new Blob(chunksRef.current, { type: mimeType || 'audio/webm' });
      if (blob.size > 0 && mountedRef.current) transcribeMutation.mutate(blob);
    };

    mediaRecorderRef.current = recorder;
    recorder.start();
    setVoiceState('recording');
    setSecondsLeft(MAX_RECORDING_SEC);

    const startedAt = Date.now();
    timerRef.current = window.setInterval(() => {
      const left = Math.max(0, MAX_RECORDING_SEC - Math.floor((Date.now() - startedAt) / 1000));
      setSecondsLeft(left);
      if (left === 0) stopRecording(); // auto-stop at 2:00
    }, 250);
  };

  // ---------------------------------------------------------------- submit

  const trimmedLength = queryText.trim().length;
  const tooShort = trimmedLength < MIN_QUERY_CHARS;
  const tooLong = trimmedLength > MAX_QUERY_CHARS;
  const lengthMessage = tooLong
    ? t('search.tooLong')
    : tooShort && (showValidation || queryText.length > 0)
      ? t('search.tooShort')
      : null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setPageError(null);
    if (tooShort || tooLong) {
      setShowValidation(true);
      textareaRef.current?.focus();
      return;
    }
    // "Find judgments citing IPC 302" lists the citing judgments directly, with no answer.
    const trimmed = queryText.trim();
    const citedIds = /\bciting\b/i.test(trimmed) ? findAllSectionRefs(trimmed) : [];
    if (citedIds.length > 0) {
      navigate(`/citing?sections=${encodeURIComponent(citedIds.join(','))}`);
      return;
    }
    queryMutation.mutate(trimmed);
  };

  if (queryMutation.isPending) {
    return (
      <div className="space-y-6">
        <PageHeader title={t('search.analysingTitle')} subtitle={t('search.analysingSubtitle')} />
        <ResearchLoadingState />
      </div>
    );
  }

  const isUploading = uploadMutation.isPending && selectedFile !== null;
  const busy = isUploading || transcribeMutation.isPending || voiceState !== 'idle';

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <PageHeader title={t('search.title')} subtitle={t('search.subtitle')} />

      {pageError && (
        <ErrorBanner error={pageError.error} title={pageError.title} onRetry={pageError.retry} />
      )}

      <Card padding="lg">
        <form onSubmit={handleSubmit} noValidate className="space-y-5">
          {/* Example query chips */}
          <div className="space-y-2">
            <div className="flex items-center gap-1.5 text-xs font-medium text-slate-600 dark:text-slate-400">
              <Sparkles className="h-3.5 w-3.5 text-brass-600 dark:text-brass-400" aria-hidden="true" />
              <span>{t('search.examplesLabel')}</span>
            </div>
            <div className="flex flex-wrap gap-2">
              {EXAMPLE_KEYS.map((key) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => {
                    setPageError(null);
                    removeFile();
                    setQueryText(t(`search.examples.${key}.text`));
                  }}
                  className="text-xs px-3 py-1.5 rounded-full border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-brand-50 dark:hover:bg-brand-900/40 hover:border-brand-200 dark:hover:border-brand-600 hover:text-brand-800 dark:hover:text-brand-200 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500"
                >
                  {t(`search.examples.${key}.label`)}
                </button>
              ))}
            </div>
          </div>

          {/* Query textarea */}
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <label
                htmlFor="research-query"
                className="text-sm font-semibold text-slate-800 dark:text-slate-200"
              >
                {t('search.queryLabel')}
              </label>
              <span
                id="query-counter"
                className={`shrink-0 text-xs font-mono tabular-nums ${
                  tooLong
                    ? 'text-rose-600 dark:text-rose-400 font-semibold'
                    : 'text-slate-500 dark:text-slate-400'
                }`}
              >
                {t('search.counter', { count: queryText.length, max: MAX_QUERY_CHARS })}
              </span>
            </div>

            <textarea
              id="research-query"
              ref={textareaRef}
              rows={7}
              value={queryText}
              onChange={(e) => setQueryText(e.target.value)}
              placeholder={t('search.queryPlaceholder')}
              aria-invalid={lengthMessage ? true : undefined}
              aria-describedby={lengthMessage ? 'query-counter query-error' : 'query-counter'}
              className={`w-full rounded-xl border bg-white dark:bg-slate-950 px-4 py-3 text-sm sm:text-base text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:ring-2 ${
                lengthMessage
                  ? 'border-rose-400 dark:border-rose-700 focus:border-rose-500 focus:ring-rose-500/20'
                  : 'border-slate-300 dark:border-slate-700 focus:border-brand-600 focus:ring-brand-500/20'
              }`}
            />

            {lengthMessage && (
              <p id="query-error" className="text-xs font-medium text-rose-600 dark:text-rose-400">
                {lengthMessage}
              </p>
            )}
          </div>

          {/* File and voice input */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {/* File drop zone */}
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
              className={`rounded-xl border-2 border-dashed p-3.5 transition-colors space-y-2.5 ${
                isDragging
                  ? 'border-brand-500 bg-brand-50 dark:bg-brand-900/30'
                  : 'border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800/50 hover:border-slate-300 dark:hover:border-slate-600'
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                    {t('search.upload.title')}
                  </p>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 break-words">
                    {t('search.upload.hint')}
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
                  disabled={isUploading}
                  onClick={() => fileInputRef.current?.click()}
                  leftIcon={<Upload className="h-3.5 w-3.5" />}
                >
                  {t('search.upload.choose')}
                </Button>
              </div>

              {selectedFile && (
                <div
                  className="flex items-start gap-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-2 text-xs"
                  aria-live="polite"
                >
                  {isUploading ? (
                    <Loader2 className="h-3.5 w-3.5 mt-0.5 shrink-0 animate-spin text-brand-600" aria-hidden="true" />
                  ) : (
                    <FileText className="h-3.5 w-3.5 mt-0.5 shrink-0 text-brand-600 dark:text-brand-400" aria-hidden="true" />
                  )}
                  <div className="min-w-0 flex-1">
                    <p className="font-medium text-slate-800 dark:text-slate-200 break-all">
                      {selectedFile.name}
                    </p>
                    <p className="text-slate-500 dark:text-slate-400">
                      {formatBytes(selectedFile.size)}
                      {isUploading && ` · ${t('search.upload.uploading')}`}
                      {uploaded && ` · ${t('search.upload.pages', { count: uploaded.pages })}`}
                    </p>
                    {uploaded?.truncated && (
                      <p className="text-amber-700 dark:text-amber-400">{t('search.upload.truncated')}</p>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={removeFile}
                    aria-label={t('search.upload.remove', { name: selectedFile.name })}
                    className="shrink-0 rounded p-0.5 text-slate-400 hover:text-slate-800 dark:hover:text-slate-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500"
                  >
                    <X className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>
              )}
            </div>

            {/* Voice recorder */}
            <div className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800/50 p-3.5 flex flex-wrap items-center justify-between gap-3">
              <div className="min-w-0" aria-live="polite">
                <p className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                  {voiceState === 'requesting'
                    ? t('search.voice.waiting')
                    : voiceState === 'recording'
                      ? t('search.voice.recording')
                      : transcribeMutation.isPending
                        ? t('search.voice.transcribing')
                        : t('search.voice.title')}
                </p>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 font-mono">
                  {voiceState === 'recording'
                    ? t('search.voice.timeLeft', { time: formatTimer(secondsLeft) })
                    : t('search.voice.hint')}
                </p>
              </div>

              {voiceState === 'recording' ? (
                <Button
                  variant="danger"
                  size="sm"
                  onClick={stopRecording}
                  leftIcon={<Square className="h-3.5 w-3.5 fill-current" />}
                >
                  {t('search.voice.stop')}
                </Button>
              ) : (
                <Button
                  variant="secondary"
                  size="sm"
                  loading={voiceState === 'requesting' || transcribeMutation.isPending}
                  onClick={startRecording}
                  leftIcon={<Mic className="h-3.5 w-3.5" />}
                >
                  {t('search.voice.record')}
                </Button>
              )}
            </div>
          </div>

          {/* Submit */}
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pt-2 border-t border-slate-100 dark:border-slate-800">
            <p className="text-xs text-slate-500 dark:text-slate-400">{t('search.privacy')}</p>
            <Button
              type="submit"
              variant="primary"
              size="lg"
              disabled={busy}
              leftIcon={<Search className="h-4 w-4" />}
              className="w-full sm:w-auto"
            >
              {t('search.submit')}
            </Button>
          </div>
        </form>
      </Card>
    </div>
  );
};
