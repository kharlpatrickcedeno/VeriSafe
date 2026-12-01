/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** Comma list of feature ids to include, e.g. "review,alerts". Empty or missing means all. */
  readonly VITE_FEATURES?: string
}
