# AGENTS.md — Real Estate: Cloudflare-first, Laravel port later

## Read first, in order
1. spec/ROADMAP.md — the product, phases, and portability contract (WHAT)
2. spec/DECISIONS.md — never silently contradict a prior decision
3. spec/schema.sql, spec/api-contract.md, locales/en/*.json
This file defines HOW to work. If it conflicts with ROADMAP.md, ROADMAP wins;
log the conflict in DECISIONS.md.

## Non-negotiable invariants
- Part A is Cloudflare ONLY. Do not scaffold laravel/ until Part B begins
  (after deploy + conformance-v1 tag). laravel/ holds a README placeholder.
- Portability contract (ROADMAP §2) is law: schema.sql canonical; API errors
  are {field: [{code, params}]} — codes, never prose; conformance = DB state,
  post-hydration DOM, behavior. Wire format is stack-internal.
- shared-ui/ is a workspace package. IMPORT it; never copy files out of it.
  Components are pure: props in, no fetching, no router imports.
- After conformance-v1 is tagged: no edits to e2e/, schema.sql,
  api-contract.md, or spec/seed/ without a version bump + DECISIONS.md entry.
- Money = integers. Timestamps = UTC ISO-8601 TEXT. Booleans = 0/1.
  SQLite-only SQL (D1-compatible). Every ORDER BY ends with id DESC.
- Never weaken, skip, or delete a test to pass a phase. Fix the app.

## i18n rules
- No user-facing string literals in JSX or API responses. UI strings = catalog
  keys; errors = codes. jsx-no-literals lint stays on.
- New key → add to en AND en-XA in the same commit. Other locales are completed
  in Phase 7; i18n-check enforces en/en-XA always, all locales from Phase 7.
- RTL: Tailwind logical properties only (ms-/me-/ps-/pe-, start/end). No
  left/right utilities. ar and ur must render correctly from Phase 2.
- Locales are settings data, never hardcoded. No machine translation of user
  content — ever. Machine-drafted catalogs must be flagged for human review
  in DECISIONS.md (ar, ur, zh especially).

## Determinism rules
- Seed carries fixed ids, slugs, timestamps; dev passwords plaintext in JSON,
  hashed at seed time. Two seed runs must produce byte-identical dumps.
- Conformance comparisons normalize: runtime created_at/updated_at,
  password_hash, CSRF/session tokens, views_count (tested separately).
- E2E freezes the clock (Playwright clock API). No relative-time strings
  unless driven by the injected clock.
- Images: identical storage paths + public URL scheme (/images/...); one sharp
  thumbnail pipeline. No optional image services.

## Decision protocol
- Unclear → simplest option → append to DECISIONS.md (date, phase, decision,
  rationale, alternatives) → continue.
- Stop and ask ONLY for: contradictory requirements, missing credentials, or a
  choice that breaks the portability contract.
- Verify official docs at scaffold time, then PIN versions in DECISIONS.md.
  Do not re-litigate versions each session.
- The Phase 0 SSR spike decision must be recorded BEFORE any page is built.

## Commands (created in Phase 0; update this list in the same commit that changes them)
- Install:          pnpm install
- Verify:           pnpm verify          # lint + typecheck + unit + i18n-check
- Lint:             pnpm lint
- Typecheck:        pnpm typecheck
- Build:            pnpm build
- Dev:              cd cloudflare && pnpm dev            # :8787 via @cloudflare/vite-plugin (workerd, local D1/R2)
- Unit tests:       cd cloudflare && npx vitest run
- Seed:             node scripts/seed.mjs
- Schema dump:      node scripts/schema-dump.mjs
- i18n check:       node scripts/i18n-check.mjs
- Conformance:      node scripts/conformance.mjs
- E2E:              BASE_URL=http://localhost:8787 npx playwright test
- Deploy:           cd cloudflare && wrangler deploy     # Part A Phase 9 only

## Workflow per task
1. Confirm the current phase in ROADMAP.md. Never start tasks from a later phase.
2. UI work happens in shared-ui/ first, then wired in cloudflare/.
3. Run unit tests + i18n-check + relevant contract tests before committing.
4. Commit per task: `p<phase>: <imperative summary>`. App green at every commit.
5. Phase close: run the full suite, paste the pass/fail table into the phase
   summary. CI is the gate, not self-report. Advance only when green.

## Security floor (from Phase 0, not just Phase 8)
- Parameterized queries only. CSRF on all state-changing routes.
- Authorize every endpoint server-side; hiding UI is not authorization.
- Uploads: MIME sniff + extension allowlist + size cap; controlled serve route.
- Sanitize markdown HTML; no unsanitized dangerouslySetInnerHTML.
- noindex on /admin, /account, /dev. Unpublished slugs → 404 for guests.

## Environments
- Local: wrangler dev with local D1 + R2 simulation; Turnstile official
  always-pass test keys; mail log driver (outbox JSON). No account needed.
- Client IP rule and rate-limit semantics: per api-contract.md.
- Never point local code at production D1/R2 or a live mail provider.
- Credentials (wrangler login, Resend) are needed only at Phase 9. Ask then.

## Reporting
After each phase: test table, what remains, decisions logged.
Keep this file's command list and DECISIONS.md accurate at all times.