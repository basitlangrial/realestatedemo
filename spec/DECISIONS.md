# DECISIONS.md

Decision protocol (AGENTS.md): unclear → simplest option → record here → continue.
Never silently contradict a prior decision. Format: date, phase, decision, rationale, alternatives.

---

## 2026-12-01 · Phase 0 · SSR spike: choose Hono + React `renderToString` (with Vite asset plumbing)

**Decision.** Public pages are rendered on the Worker by Hono route handlers that call
React DOM Server's `renderToString` on pure components imported from `shared-ui/`.
`vite-ssr-components` supplies `<ViteClient/>`, `<Script/>`, `<Link/>` and
`<ReactRefresh/>` so dev HMR and production asset hashing work. We do **not** adopt
React Router framework mode. The fallback (injecting `<meta>`/prerendered fragments
into a static shell) is rejected.

**Rationale.**
1. ROADMAP §5 already mandates Hono as the API layer. Using the same Hono app as the
   page server gives one request pipeline, one place for CSRF/authz, and no second
   router to keep in sync.
2. Locale-prefixed URLs (`/`, `/ar/...`), `hreflang`, per-locale canonical, `dir`
   and the language switcher are core Phase 0–3 requirements. Owning the HTML
   document in our own renderer makes these explicit rather than fighting a
   framework's route/file conventions.
3. `shared-ui/` must contain pure components (props in, no fetching, no router
   imports) and must be imported unchanged by the Laravel/Inertia stack in Part B.
   React Router framework mode couples pages to RR loaders/actions; Hono SSR keeps
   the components stack-neutral, which is exactly the portability contract.
4. Smaller surface and less tooling churn: RR v8 added RSC framework mode recently
   and Cloudflare's guide notes SPA mode is unsupported with the Cloudflare Vite
   plugin; ROADMAP §9 already calls out "SSR tooling churn" as a risk. Hono's
   Cloudflare+Vite path is documented as the recommended full-stack setup.
5. `renderToString` (not `renderToReadableStream`) is chosen for Phase 0 because the
   output is a single deterministic string: easy to assert in unit/conformance
   tests and fully crawler-visible on first byte. The public pages are small, so
   streaming buys nothing yet; switching to streams later does not change the
   architecture.

**Alternatives considered.**
- *React Router framework-mode SSR on Workers*: officially supported (Cloudflare
  docs + `create-cloudflare --framework=react-router`, `ssr: true`). Rejected for
  the second router and for coupling shared-ui pages to RR conventions; higher
  churn risk. Revisit only if loader-driven data fetching becomes dominant.
- *Meta-injection / static-shell fallback*: rejected. It can satisfy social
  previews but not crawler-visible content, which is the spike's requirement.
  SEO tradeoff if ever forced to use it: bots that do not execute JS would see
  empty content containers, so organic indexing and link previews degrade; would
  need prerendering per locale and would multiply slug/canonical combinations.

**Verification sources (at scaffold time, 2026-12-01).**
- https://developers.cloudflare.com/workers/framework-guides/web-apps/react-router
- https://hono.dev/docs/getting-started/cloudflare-workers-vite
- https://github.com/yusukebe/vite-ssr-components (React example uses React DOM Server + `@cloudflare/vite-plugin`)

---

## 2026-12-01 · Phase 0 · Pinned toolchain versions

Verified against the npm registry on 2026-12-01 and checked for peer compatibility.
Compatibility constraints found: `typescript-eslint@8.74.0` requires TypeScript
`<6.1.0` (so TS 7 is excluded); `eslint-plugin-react@7.37.5` supports ESLint through
9.x (so ESLint 10 is excluded); `@cloudflare/vite-plugin@1.70.2` requires Vite
`^6.1 || ^7 || ^8` and Wrangler `^4.168`.

| Package | Pin |
| --- | --- |
| react / react-dom | 19.3.1 |
| hono | 4.13.23 |
| vite | 8.4.0 |
| @cloudflare/vite-plugin | 1.70.2 |
| vite-ssr-components | 0.9.0 |
| @vitejs/plugin-react | 6.3.0 |
| wrangler | 4.169.1 |
| typescript | 5.9.3 |
| vitest | 5.1.2 |
| drizzle-orm / drizzle-kit | 0.45.4 / 0.31.11 |
| i18next / react-i18next | 27.2.10 / 18.0.3 |
| tailwindcss / @tailwindcss/vite | 4.3.5 |
| eslint / typescript-eslint / eslint-plugin-react | 9.39.5 / 8.74.0 / 7.37.5 |
| @types/node | 22.20.7 |
| @types/react / @types/react-dom | 19.3.3 / 19.3.0 |
| globals | 17.14.0 |
| zod | 4.6.7 |
| @playwright/test | 1.65.1 |

Do not re-litigate versions each session. Upgrade only with a new entry here.

**Compatibility date:** `2026-11-30` (the newest date accepted by the pinned
workerd/miniflare binary). Cloudflare's guide says "today's date", but
`2026-12-01` failed local startup; the date is raised only when the pinned
runtime supports it.

---

## 2026-12-01 · Phase 0 · Dev server command

**Decision.** `cd cloudflare && pnpm dev` runs Vite 8 with
`@cloudflare/vite-plugin`; `server.port` is 8787 so the command contract in
AGENTS.md (`:8787`, local D1/R2 in workerd) is preserved. `wrangler dev` is kept
only for inspecting an already-built Worker; production deploy stays
`wrangler deploy` in Phase 9. AGENTS.md's command list is updated in the same
commit that introduces this change.

---

## 2026-12-01 · Phase 0 · Locale catalogs present at Phase 0

**Decision.** Full key parity is enforced for `en` and `en-XA` in Phase 0.
`ar` carries only the bootstrap keys needed by the SSR'd placeholder home so the
Phase 0 RTL acceptance can be met. Remaining keys and the other eight locales are
completed in Phase 7. `i18n-check` treats non-en/en-XA catalogs as allowed subsets
of `en` until Phase 7, then requires full parity. Drafted catalogs are
hand-authored placeholders, not machine translations of user content.

---

## 2026-12-01 · Phase 0 · Scope of `schema.sql` / seed / contract artifacts

**Decision.** Phase 0 writes the canonical artifacts (`schema.sql`,
`api-contract.md`, deterministic seed JSON). Phase 1 consumes them: Drizzle
migrations from `schema.sql`, the real seeder writing to local D1/R2, and the
byte-identical dump check. Phase 0 `scripts/seed.mjs` therefore only validates the
seed JSON's determinism and prints a digest; it does not write to D1.

---

## 2026-12-01 · Phase 0 · Health endpoint shape

**Decision.** `GET /health` returns
`{ "status": "ok", "service": "realestate", "checks": { "d1": "ok" } }` with
`cache-control: no-store`. D1 is probed with `SELECT 1`; no timestamps are
included so the response is byte-stable for contract comparison.
