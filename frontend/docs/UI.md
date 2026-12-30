# InsightPDF UI & Architecture Guide

InsightPDF uses plain CSS with CSS custom properties (no Tailwind or UI kits), `lucide-react` icons, and a single Spring Boot-compatible API layer under `src/api/`.

## Design Tokens (`src/index.css`)

Light and dark themes switch automatically via `@media (prefers-color-scheme: dark)`.

- **Brand / Accent**: `--color-accent`, `--color-accent-hover`, `--color-accent-violet`, `--color-accent-soft`, `--color-accent-border`, `--gradient-accent`, `--gradient-brand-panel`
- **Neutrals**: `--color-bg`, `--color-bg-elevated`, `--color-surface`, `--color-surface-muted`, `--color-surface-hover`, `--color-border`, `--color-border-strong`, `--color-text`, `--color-text-secondary`, `--color-text-muted`, `--color-text-subtle`
- **Semantic**: `--color-success*`, `--color-warning*`, `--color-danger*`, `--color-info*`
- **Typography**: `--font-sans` (Inter with system-ui fallback), `--font-mono`, `--text-xs` through `--text-4xl`, `--leading-*`, `--weight-*`
- **Spacing & Radii**: `--space-1` through `--space-16`, `--radius-xs` through `--radius-full` (10–14px cards/inputs/bubbles)
- **Elevation & Motion**: `--shadow-xs` through `--shadow-lg`, `--shadow-focus`, `--transition-fast/base/slow`, `prefers-reduced-motion` support

## Reusable Components (`src/components/`)

Each component ships with a colocated CSS file:

- `Button` — variants: `primary`, `secondary`, `ghost`, `danger`; sizes: `sm`, `md`, `lg`; `loading`, `fullWidth`, `iconLeft`/`iconRight`
- `IconButton` — accessible icon-only action button (`ghost`, `subtle`, `danger`)
- `Input` — label, inline error, hint, leading icon, built-in password show/hide toggle
- `Card` — surface container with padding options and optional hover elevation
- `Badge` / `StatusBadge` — semantic badges plus PDF statuses (`UPLOADED`, `PROCESSING` with spinner, `READY`, `FAILED`)
- `Spinner` — accessible loading indicator (`xs`, `sm`, `md`, `lg`)
- `Skeleton` — shimmer placeholders for loading states
- `EmptyState` — SVG/visual empty state with message and CTA
- `Toast` — `ToastProvider` + `useToast()` hook (`success`, `error`, `warning`, `info`)
- `Modal` — accessible dialog with Escape handling and backdrop dismiss
- `Tabs` — keyboard-navigable tab bar (`ArrowLeft`/`ArrowRight`/`Home`/`End`)
- `ProtectedRoute` — redirects unauthenticated users to `/login`
- `Layout` — sticky glass header, nav links, demo indicator, avatar dropdown, mobile drawer
- `DocumentCard` — PDF summary card with status, metadata, "Open chat", and delete action
- `UploadDropzone` — drag-and-drop PDF uploader (20 MB limit, validation, progress bar)
- `MindMapViewer` — interactive, collapsible tree for `{ root: MindNode }`

## Switching from Mock Data to the Real Spring Boot API

No component or page imports mock data or calls `fetch`/`axios` directly. Everything goes through `src/api/index.js`.

To connect the real Spring Boot backend:

1. Create or update `.env` (or export from `src/config.js`):
   ```env
   VITE_USE_MOCK=false
   VITE_API_BASE_URL=http://localhost:8080/api
   ```
   (When using a Vite dev proxy, omit `VITE_API_BASE_URL` to use `/api`.)
2. Restart the dev server (`npm run dev`).
3. Verify requests go to your Spring Boot endpoints defined in [API_CONTRACT.md](./API_CONTRACT.md).

### Helpful Mock Testing Hints (when `VITE_USE_MOCK=true`)

- **Login**: Pre-filled with `alex@insightpdf.io` / `password123`. Prefix email with `invalid` to test a `401 INVALID_CREDENTIALS` error.
- **Polling**: `Annual_Financial_Summary_Draft.pdf` starts as `PROCESSING` and transitions to `READY` after ~8 seconds, showcasing automatic polling stop.
- **Unanswered chat**: Ask about the European sales budget (or include `salary`/`weather`) to preview the distinct "not found in document" bubble style.
- **Chat error event**: Include `trigger error` or `simulate error` in a chat message to preview `LLM_FAILED` error handling and retry.
