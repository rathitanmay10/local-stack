# LocalStack Frontend

React 19 + TypeScript + Vite SPA. TanStack Router (code-based routes) + TanStack Query, Tailwind v4.

## Setup

```bash
pnpm install
pnpm dev      # http://localhost:5173, proxies /api → http://localhost:8000
pnpm build    # typecheck (tsc -b) + production build
```

Backend must be running on port 8000 (see ../backend/README.md).

## Structure

```
src/
├── app/                 # router assembly, root layout, root route
│   ├── root-route.ts    # exports rootRoute — features attach to this
│   ├── root-layout.tsx  # sidebar nav + workspace switcher + <Outlet/>
│   └── router.tsx       # imports every feature's routes, builds route tree
├── features/            # one folder per feature, self-contained
│   └── <feature>/
│       ├── api.ts       # TanStack Query hooks for this feature
│       ├── components/  # feature components
│       └── routes.tsx   # exports `<feature>Routes: Route[]`
└── shared/
    ├── api/             # client.ts (fetch wrapper + X-Workspace-Id), types.ts
    ├── ui/              # button, input, card, modal, spinner
    └── lib/             # cn(), date formatters
```

## Rules

- Features never import from other features — only from `@/shared/*` and `@/app/root-route`.
- The active workspace id is injected into every request by `shared/api/client.ts`; switching workspaces invalidates all queries.
- Theme tokens (Tailwind v4 `@theme` in `index.css`): `surface`, `surface-muted`, `ink`, `ink-muted`, `accent`, `accent-soft`, `line`.
- TS strict + `verbatimModuleSyntax` + `erasableSyntaxOnly`: use `import type`, no enums, no constructor parameter properties.
