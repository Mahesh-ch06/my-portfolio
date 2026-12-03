/// <reference types="vite/client" />

declare const __BUILD_DATE__: string

interface ImportMetaEnv {
  readonly VITE_VERCEL_ANALYTICS: boolean
  readonly VITE_PUBLIC_SITE_URL?: string
}
