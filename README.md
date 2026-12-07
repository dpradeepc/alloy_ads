# Delivered Profit web app

Stack: React 18, TypeScript, Vite, Tailwind CSS 4, React Router, TanStack Query, Recharts, Zod.

    npm install
    cp .env.example .env     # VITE_API_MODE=mock uses built-in sample data
    npm run dev

## Going live
Set `VITE_API_MODE=live` and `VITE_API_URL=https://your-backend`. Nothing else changes: every screen calls `get('/path', params)` in `src/api/client.ts`, which hits `{VITE_API_URL}/v1/path` in live mode and `src/api/mock.ts` in mock mode (the mock is not bundled in live builds). Mock routes, paths and response shapes follow the backend spec (`{ data, meta }`, money in paise).
Auth: call `setTokenProvider(() => token)` from your OIDC client; the token is sent as a Bearer header.

## Where things are
- `src/api/client.ts` fetch wrapper, error envelope, mode switch
- `src/api/mock.ts` sample data, one handler per endpoint
- `src/ui.tsx` filters (URL params), KPI cards, tables, charts, declarative `Blocks`
- `src/pages.tsx` the seven screens; most are a list of blocks (endpoint plus columns)

## Not in the spec yet
`/skus/summary` and `/couriers/summary` (KPI cards for those screens) need adding to the backend spec.
Not built yet: order timeline drawer, alert acknowledge and rule editing, cost master admin, per-endpoint Zod schemas, login.
