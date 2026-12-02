# FizyoPlan – Web

React 19 + TypeScript (Vite) · React Router · TanStack Query · React Hook Form + zod.

```bash
npm install
npm run dev     # http://localhost:5173 (the server must run on localhost:4000)
npm run build
```

## Folders
- `src/api/` – `client.ts` (fetch + token + ApiError), `endpoints.ts` (typed endpoints + React Query keys), `hooks.ts`, `admin.ts`
- `src/context/` – session (`AuthContext`) and accessibility preferences (`PreferencesContext`: theme, font size)
- `src/components/` – shared components (`ui.tsx`, `form.tsx`, `Layout.tsx`) and domain components
- `src/pages/` – pages (`admin/` is the admin panel)
- `src/styles/global.css` – design tokens (light / dark / high contrast) and shared classes
- `src/types/api.ts` – server DTO types (in sync with `server/API.md`)
