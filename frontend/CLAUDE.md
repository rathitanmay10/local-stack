# Frontend Instructions

Feature-modular SPA. Each feature is self-contained in `src/features/<name>/`.

- Features NEVER import other features. Cross-feature data (e.g. a project's tasks) goes through this feature's own `api.ts` hitting the REST endpoint directly.
- Shared code only via `@/shared/*`; route attachment via `@/app/root-route` (`rootRoute`).
- Route contract: `features/<name>/routes.tsx` exports `<name>Routes` (array of `createRoute` results). `src/app/router.tsx` is the only place routes are assembled — touch it only when adding/removing a feature.
- Server state lives in TanStack Query hooks inside `features/<name>/api.ts`. Query keys namespaced by feature (`['notes']`, `['notes', id]`). Mutations invalidate their list key (+ `['dashboard']` for anything dashboard-visible).
- API calls only through `api.*` from `@/shared/api/client.ts` — it adds the `X-Workspace-Id` header. Types come from `@/shared/api/types.ts`; update there when backend schemas change.
- Compiler constraints (build fails otherwise): `import type` for type-only imports, no TS enums, no constructor parameter properties, named exports only.
- Styling: Tailwind utilities with theme tokens (`bg-surface`, `text-ink`, `text-ink-muted`, `border-line`, `text-accent`, `bg-accent-soft`). lucide-react for icons. shared/ui primitives (Button, Input, Textarea, Card, Modal, Spinner) before hand-rolling.
- Verify with `pnpm build` (runs tsc) before finishing.
