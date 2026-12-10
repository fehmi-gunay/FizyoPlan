/// <reference types="vite/client" />

interface ImportMetaEnv {
  // "1" in `npm run dev` answers /api requests from `src/api/mocks/` (dev only; never in a production build)
  readonly VITE_API_MOCK?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
