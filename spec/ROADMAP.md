# Real Estate Agency Website — Cloudflare-first, Laravel port later
One product. Build it once on Cloudflare, freeze a conformance suite, then port
to Laravel against that frozen target. Worldwide-ready: 10 UI languages, RTL,
locale-aware formatting, settings-driven per deployment.

## 0. How the agent uses this document
1. Read fully before writing code. Work phase by phase; CI is the gate, not self-report.
2. This file + spec/ are the source of truth. Unclear → simplest decision →
   log in spec/DECISIONS.md → continue. Stop only for contradictions or credentials.
3. Verify current official docs at scaffold time, then PIN versions in DECISIONS.md.
4. Commit per task: `p<phase>: <imperative summary>`. Keep the app green at every commit.
5. Part B does not start until Part A is deployed and `conformance-v1` is tagged.
6. After the freeze, any change to schema/contract/seed/suite requires a version
   bump and a DECISIONS.md entry. The tag is law.

## 1. Product definition
Visitors browse/search properties for sale or rent, view details, save favorites,
send inquiries or request viewings (guests allowed). Staff manage everything in
/admin. Roles: admin (all), agent (own properties + their inquiries), customer
(favorites, own inquiries). Public pages: home, /properties, /properties/{slug},
/agents, /agents/{slug}, /blog(+slug), /about, /contact, /p/{slug}, auth, account.
Admin: dashboard, properties (images, publish rules), inquiries/viewings board,
agents, cities/areas, types, amenities, pages, posts, users, settings.
One deployment = one agency (white-label via settings: name, logo, contacts,
currency, units, locale, timezone). Multi-tenancy is OUT of scope.

## 2. Portability contract (replaces the parity contract)
These artifacts make Laravel a translation job. Build them during Part A:
1. spec/schema.sql — canonical SQLite (D1-compatible). Laravel migrations derive from it.
2. spec/api-contract.md — routes, params, validation codes, response shapes,
   business rules. Conformance is defined at three levels: (a) database state,
   (b) post-hydration DOM, (c) user-visible behavior. HTTP wire format is
   stack-internal (JSON SPA vs Inertia).
3. locales/ — one message-catalog source for BOTH stacks (Laravel loads the same
   JSON via a small loader; no forked copy).
4. spec/seed/*.json — deterministic: fixed ids, slugs, timestamps; plaintext dev
   passwords hashed per stack at seed time; images in spec/seed/images/.
5. shared-ui/ — workspace package of pure presentational React components
   (props in, no fetching, no router imports). Imported by both apps. Never copied.
6. e2e/ + scripts/conformance — BASE_URL-parameterized suite. Tagged at freeze;
   Part B runs the same tag.
Invariants: money = integer; timestamps = UTC ISO-8601 TEXT; booleans = 0/1;
enums = TEXT + CHECK; every ORDER BY ends with id DESC; API validation errors
are {field: [{code, params}]} — codes, never prose; slugs deterministic (§3).

## 3. i18n specification
Locales (settings data, not code): en (default), zh (Simplified), hi, es, fr,
ar (RTL), bn, pt (BR), ru, ur (RTL). Top 10 by total speakers; swapping locales
= editing settings + adding catalog files.
Settings keys: default_locale, enabled_locales[], agency_timezone,
number_format (western|south_asian|auto), default_area_unit, currency.
Schema additions to the previous schema: users.locale, properties.content_lang,
posts.content_lang, pages.content_lang. Everything else unchanged.

Rules:
- URLs: default locale at root; others prefixed /{locale}/... (/ar/properties).
  Switcher preserves the current page, sets cookie + users.locale. hreflang
  alternates + x-default on every public page; localized sitemap; per-locale canonical.
- Translated: all UI chrome, validation, emails, meta templates. NOT translated:
  user content (titles, descriptions, posts) — stored with content_lang. Content
  translation is v2 (translations table). No machine translation of content in v1.
- Catalogs: locales/{locale}/{common,public,admin,validation,emails}.json.
  en is the source. Stable keys. CI fails on missing keys, orphan keys, and
  hardcoded JSX literals (jsx-no-literals). Pseudo-locale en-XA (accented,
  elongated) exposes truncation and missed strings.
- Emails rendered server-side from the same catalogs: visitor's locale for
  confirmations, agent's locale for notifications.
- RTL: dir on <html>; Tailwind logical properties ONLY (ms-/me-/ps-/pe-,
  start/end); mirror directional icons. ar + ur screenshot tests.
- Formatting: Intl.NumberFormat / DateTimeFormat with active locale; dates in
  agency_timezone. south_asian compact mode with exact thresholds (1 lakh =
  100,000; 1 crore = 10,000,000) when number_format=south_asian, or auto with
  PKR/INR/BDT. Area shown in the listing's unit; fixed conversions:
  1 marla = 225 sqft, 1 kanal = 20 marla, 1 sqm = 10.7639 sqft.
- Slugs: transliterate title to ASCII; empty result → {type}-{id}; collision →
  -2, -3; retry on unique violation. Deterministic across stacks.
- Fonts: self-host subsetted Noto (Latin, Devanagari, Bengali, Arabic; Nastaliq
  for ur) with unicode-range; system stack for CJK.

## 4. Repository layout
realestate/
  spec/        ROADMAP.md, DECISIONS.md, schema.sql, api-contract.md, seed/
  locales/     {en,zh,hi,es,fr,ar,bn,pt,ru,ur,en-XA}/*.json
  shared-ui/   workspace package: pages, components, lib/format.ts, lib/i18n.ts
  cloudflare/  Workers app (Part A)
  laravel/     empty until Part B (README placeholder)
  e2e/         Playwright conformance suite
  scripts/     seed, schema-dump, schema-diff, conformance, i18n-check
  .github/workflows/ci.yml

## 5. Technology (Cloudflare)
Workers + static assets; Hono API; Vite + React + TypeScript; D1 + Drizzle;
R2 with one public path scheme (/images/...) and one sharp thumbnail pipeline
(original + one thumbnail; no optional image services); sessions in D1
(HttpOnly/Secure/SameSite=Lax), PBKDF2 via WebCrypto; CSRF on all mutations;
Turnstile (official always-pass test keys in dev/E2E); Mailer interface with
Resend adapter + log driver writing outbox JSON; i18next + react-i18next;
Vitest; Wrangler; Playwright. Client IP rule: CF-Connecting-IP →
X-Forwarded-For → socket. Rate limit: fixed window, 5/hour/IP.

## 6. Part A — Cloudflare (the reference implementation)

Phase 0 — Foundations + architecture spike
Monorepo + workspace; scaffold Worker/Vite/D1; SSR SPIKE: public pages must
serve crawler-visible HTML — evaluate React Router framework-mode SSR on
Workers vs Hono + renderToString; pick one, record in DECISIONS.md (fallback:
meta-injection, with the SEO tradeoff written down). Design tokens with logical
properties; locales infra + en catalog + en-XA; schema.sql, api-contract.md,
seed JSON written; CI skeleton (lint, typecheck, unit, i18n-check).
Acceptance: staging deploy serves SSR'd placeholder home in en and ar (RTL
flips correctly); CI green; /health returns the contract shape.

Phase 1 — Schema + deterministic seed
Drizzle migrations from schema.sql; seeder (fixed ids/timestamps, images copied
to local R2 with identical paths + thumbnails); scripts/schema-dump produces a
normalized snapshot (affinity, constraints, indexes; plumbing tables excluded)
committed to spec/. Acceptance: two seed runs → byte-identical dumps.

Phase 2 — Design system + i18n plumbing
Header/footer/nav/language switcher, mobile menu, property/agent cards, form
components, pagination, empty states, skeletons, toast, 404. All strings via
keys. /dev/components (prod-disabled) renders in en, ar, en-XA.
Acceptance: gallery identical across locales modulo translation; literal lint clean.

Phase 3 — Public browsing
Home; listings with all filters/sort/pagination reflected in URL (id tiebreak);
detail (gallery/lightbox, facts, amenities, lazy Leaflet/OSM, similar, WhatsApp,
share); agents list/profile. Localized routes + hreflang + meta per locale.
Acceptance: search contract tests (same query → same order); all enabled locale
prefixes work; unpublished slug → 404 for guests.

Phase 4 — Inquiries, viewings, contact
Forms with validation codes; honeypot + Turnstile; rate limit; localized emails
both directions via outbox. Acceptance: error codes identical across locales
(prose localized); rate-limit test triggers at 5; rows match contract.

Phase 5 — Auth, roles, accounts
Register/login/reset (localized emails); role middleware + policies; favorites
with optimistic UI; account pages; users.locale.
Acceptance: permission matrix test (guest/customer/agent/admin × every route).

Phase 6 — Admin + content
Dashboard; properties CRUD (upload, drag-reorder, cover, publish rules:
published_at set once, cover required); inquiries board (status, notes); CRUD
for agents/locations/types/amenities/pages/posts/users; settings incl. locales.
Public blog + static pages with sanitized markdown.
Acceptance: state-transition tests pass; agents cannot touch others' data.

Phase 7 — Localization pass
Complete the 9 remaining catalogs (AI-assisted draft + human review for ar/ur/
zh); font subsets; locale-aware formatters; localized sitemap/robots/JSON-LD/
og:locale. Acceptance: zero missing keys; screenshots en/ar/zh/ur × 2 viewports;
Lighthouse ≥ 90 performance + SEO on home/listings/detail.

Phase 8 — Hardening + conformance freeze
Security review (CSRF, markdown XSS, upload MIME sniff + size cap, SQLi, authz
on every endpoint); a11y pass incl. RTL; privacy/terms pages + account deletion;
error logging; full e2e + visual suite green. TAG conformance-v1 (suite +
schema + contract + seed). Acceptance: CI green; tag pushed; DEPLOY.md written.

Phase 9 — Deploy
Production D1/R2, migrations, secrets, domain, caching, D1 time-travel backups.
Acceptance: live smoke (/health, home en + one prefixed locale, property page,
inquiry submission); prod Lighthouse ≥ 90.

## 7. Part B — Laravel port (starts only after conformance-v1)
L0 Scaffold: React starter kit, Inertia SSR enabled, SQLite foreign_keys ON,
   workspace shared-ui import, migrations from schema.sql, same seeder, locale
   loader reading locales/. Acceptance: schema-diff vs frozen snapshot clean;
   seed diff clean.
L1 Public + forms: controllers pass props to the same shared-ui pages; identical
   routes incl. locale prefixes; FormRequests emitting the same codes; same
   Turnstile/rate-limit semantics; mailers from same catalogs.
   Acceptance: public + inquiry conformance subsets green.
L2 Auth/roles/accounts: starter auth + role column + policies.
   Acceptance: permission matrix green.
L3 Admin + content/SEO: same pages via Inertia; settings; sitemap/hreflang.
   Acceptance: FULL conformance suite green against the frozen tag.
L4 Deploy: Herd docs, Forge/VPS, R2 disk, queue + scheduler; conformance run
   against both production URLs; parity report table.
   Acceptance: both pass; visual diff under threshold.

## 8. Conformance suite rules
Levels: DB state, post-hydration DOM, behavior. Normalize: runtime timestamps,
password_hash, CSRF/session tokens, views_count (tested separately).
Determinism: fixed seed, frozen Playwright clock, id tiebreaks, absolute dates
or injected clock. Visual: en/ar/zh/ur × mobile/desktop, animations off, fonts
ready, maxDiffPixelRatio 0.001, dynamic regions masked.

## 9. Definition of done + risks
Done: all features live in both stacks; frozen conformance green on both;
docs + DECISIONS complete. Risks: scope creep (multi-tenancy, content machine
translation, extra locales = v2); SSR tooling churn (spike + pin); translation
quality (human review ar/ur/zh); RTL retrofit (logical props from Phase 0);
port drift (the frozen tag is law).