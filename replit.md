# SpendWise

A personal expense tracker that gives users a clear view of their spending with charts, categorization, and monthly summaries.

## Run & Operate

- `pnpm --filter @workspace/api-server run dev` — run the API server (port 8080)
- `pnpm --filter @workspace/expense-tracker run dev` — run the frontend (port 25762)
- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from the OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)
- Required env: `DATABASE_URL` — Postgres connection string

## Stack

- pnpm workspaces, Node.js 24, TypeScript 5.9
- Frontend: React 19 + Vite + Tailwind v4 + shadcn/ui + Recharts + Wouter + TanStack Query
- Auth: Clerk (managed) — `@clerk/react` (frontend), `@clerk/express` (backend)
- API: Express 5
- DB: PostgreSQL + Drizzle ORM
- Validation: Zod (`zod/v4`), `drizzle-zod`
- API codegen: Orval (from OpenAPI spec)
- Build: esbuild (CJS bundle)

## Where things live

- `lib/db/src/schema/` — DB schema (users.ts, expenses.ts, subscriptions.ts)
- `lib/api-spec/` — OpenAPI spec + Orval config
- `lib/api-client-react/src/generated/api.ts` — generated React Query hooks
- `artifacts/api-server/src/routes/` — Express route handlers
- `artifacts/api-server/src/app.ts` — Express app with Clerk middleware
- `artifacts/expense-tracker/src/` — React frontend

## Architecture decisions

- Contract-first API: OpenAPI spec → Orval codegen → typed hooks + Zod schemas
- Clerk handles all auth state; web uses session cookies (no manual token injection)
- Plans are hardcoded in subscriptions route (Free/Pro/Premium). Stripe deferred.
- API and frontend served on same domain via reverse proxy (api on `/api`, frontend on `/`)
- `useGetExpenseOverview` returns totalThisMonth, totalLastMonth, totalThisYear, expenseCount, topCategory, budgetUsedPercent

## Product

- Landing page with feature overview and pricing tiers
- Sign in / Sign up via Clerk (Google, email, etc.)
- Dashboard: 4 stat cards + monthly area chart + recent expenses
- Expenses page: filterable list with add/delete
- Analytics: trend chart + category bar chart + percentage breakdown
- Subscription page: Free/Pro/Premium plan selection (Stripe pending)
- Profile page: name, email, currency, monthly budget

## User preferences

_Populate as you build — explicit user instructions worth remembering across sessions._

## Gotchas

- `Show` component from `@clerk/react` (not `SignedIn`/`SignedOut` — those don't exist in this version)
- Routes must be `path="/sign-in/*?"` (optional wildcard) for Clerk OAuth callbacks
- `<SignIn path>` and `<SignUp path>` must use full absolute paths including basePath
- Do NOT use `setAuthTokenGetter` for web — Clerk uses session cookies
- The `useListExpenses` hook accepts optional query params as first arg, then options as second

## Pointers

- See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details
