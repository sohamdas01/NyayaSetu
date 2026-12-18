/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** Backend base URL, e.g. http://localhost:8000 */
  readonly VITE_API_BASE_URL?: string;
  /** Older name for VITE_API_BASE_URL; read only if the new one is unset. */
  readonly VITE_API_URL?: string;
  /** "true" | "false". If unset, mocks are on in dev and off in production builds. */
  readonly VITE_USE_MOCKS?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
