/// <reference types="vite/client" />

declare const __APP_VERSION__: string;

interface Window {
  __NodeStatusTheme?: {
    version?: string;
    config?: unknown;
    raw?: unknown;
  };
}
