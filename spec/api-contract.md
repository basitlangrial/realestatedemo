# API contract (canonical, Part A ↔ Part B)

This document is the stack-internal-independent contract. HTTP wire format is
allowed to differ (JSON SPA on Cloudflare, Inertia on Laravel); conformance is
defined at three levels: (a) database state, (b) post-hydration DOM, (c) user-visible
behavior. Any change after `conformance-v1` requires a version bump and a
`DECISIONS.md` entry.

## 1. Global rules

- Money is an integer in minor units. Timestamps are UTC ISO-8601 TEXT with
  milliseconds (`2026-01-01T00:00:00.000Z`). Booleans are 0/1. Enums are TEXT with
  CHECK constraints. `spec/schema.sql` is canonical; Laravel migrations derive from it.
- Every ordered query ends with `id DESC` as its final sort key (deterministic tiebreak).
- Validation failure returns HTTP 422 with a body of shape
  `{ [field]: [{ "code": "CODE", "params"?: {...} }] }`. Codes only — never prose.
  General (non-field) failures use the reserved field key `_`.
- Public API failures use codes too: 404 `{ "error": { "code": "not_found" } }`,
  401 `{ "error": { "code": "unauthenticated" } }`, 403
  `{ "error": { "code": "forbidden" } }`, 429
  `{ "error": { "code": "rate_limited", "params": { "retry_after": <seconds> } } }`.
- Client IP resolution order: `CF-Connecting-IP` → `X-Forwarded-For` (first value)
  → socket address. Rate limit: fixed window, 5 requests/hour/IP for public
  mutations (inquiry, viewing, contact, register, password reset request).
- CSRF token is required on every state-changing route; token lives in the D1
  session row and is returned to the client with the page. Sessions are
  HttpOnly/Secure/SameSite=Lax.
- Guest mutations require Turnstile. In dev/E2E the official always-pass test
  keys are used.
- Slugs: transliterate title to ASCII lowercase; empty result → `{type}-{id}`;
  collision → `-2`, `-3`, …; retry once more on a unique violation. Deterministic
  across stacks.
- Locale: default locale at root (`/properties`), all others prefixed
  (`/ar/properties`). `dir` is `rtl` for `ar` and `ur`, otherwise `ltr`.
  UI strings, validation, email subjects/bodies and meta come from the catalogs;
  user content is never machine translated and is stored with `content_lang`.

## 2. Endpoint inventory

### 2.1 Contract endpoints (Phase 0)

`GET /health` → 200, `cache-control: no-store`:
```json
{ "status": "ok", "service": "realestate", "checks": { "d1": "ok" } }
```
The D1 check is `SELECT 1`. No timestamp is included so the body is byte-stable.

### 2.2 Public pages (HTML; compared post-hydration)

`/`, `/properties`, `/properties/{slug}`, `/agents`, `/agents/{slug}`,
`/blog`, `/blog/{slug}`, `/about`, `/contact`, `/p/{slug}`, `/login`,
`/register`, `/request-reset`, `/reset/{token}`, `/account`.
Every public page emits `<html lang>`, `dir`, per-locale canonical, `hreflang`
alternates plus `x-default`, localized `<title>`/description and `og:locale`.
Unpublished slugs return 404 for guests. `/admin`, `/account`, `/dev` are
`noindex`.

### 2.3 Public data endpoints

| Method | Path | Query / body | Notes |
| --- | --- | --- | --- |
| GET | `/api/properties` | `purpose=sale\|rent`, `city`, `area`, `type`, `amenities` (csv ids), `min_price`, `max_price`, `beds`, `q`, `sort`, `page`, `per_page` | Only `status=published`. Sort must be deterministic with final `id DESC`. |
| GET | `/api/properties/{slug}` | — | 404 unless published or caller owns it. Increments `views_count` once per session. |
| GET | `/api/agents`, `/api/agents/{slug}` | — | Only `published=1` for guests. |
| GET | `/api/cities`, `/api/areas`, `/api/types`, `/api/amenities` | optional `city` for areas | Reference data. |
| GET | `/api/blog`, `/api/blog/{slug}`, `/api/pages/{slug}` | — | Published only. Markdown sanitized before render. |

Sort values: `relevance`, `price_asc`, `price_desc`, `newest` (default). Every
sort appends `id DESC`.

### 2.4 Mutations (guests allowed where noted)

| Method | Path | Body | Codes |
| --- | --- | --- | --- |
| POST | `/api/inquiries` | `property_id?`, `name`, `email`, `phone?`, `message`, `locale`, `website` (honeypot), `turnstile_token` | `required`, `invalid_email`, `invalid_property`, `honeypot_triggered`, `turnstile_failed`, `rate_limited` |
| POST | `/api/viewings` | `property_id`, `name`, `email`, `phone?`, `desired_at`, `message?`, `locale`, honeypot, turnstile | as above + `invalid_datetime` |
| POST | `/api/contact` | `name`, `email`, `subject`, `message`, locale, honeypot, turnstile | as above |
| POST | `/api/auth/register` | `name`, `email`, `password`, `locale` | `required`, `invalid_email`, `password_too_short`, `email_taken`, `turnstile_failed` |
| POST | `/api/auth/login` | `email`, `password` | `invalid_credentials`, `rate_limited` |
| POST | `/api/auth/logout` | — | `unauthenticated` |
| POST | `/api/auth/request-reset` | `email`, turnstile | `invalid_email`, `rate_limited` |
| POST | `/api/auth/reset` | `token`, `password` | `invalid_token`, `password_too_short` |
| GET | `/api/account` | — | `unauthenticated` |
| GET | `/api/account/favorites` | — | `unauthenticated` |
| POST | `/api/favorites` | `property_id` | `unauthenticated`, `invalid_property` |
| DELETE | `/api/favorites/{propertyId}` | — | `unauthenticated`, `not_found` |

Emails render server-side from the same catalogs: visitor locale for
confirmations, agent locale for internal notifications. Delivery is the `log`
driver in local/E2E (outbox JSON) and the Resend adapter only in production.

### 2.5 Admin (Phase 6; roles enforced server-side)

`GET /api/admin/dashboard`; CRUD under `/api/admin/properties`, `/agents`,
`/cities`, `/areas`, `/types`, `/amenities`, `/pages`, `/posts`, `/users`,
`/inquiries`, `/viewings`, `PUT /api/admin/settings`.

Permission matrix: `admin` = all; `agent` = own properties and inquiries on
them; `customer` = favorites and own inquiries only; `guest` = public reads and
the guest mutations above. Hiding UI is never authorization.

Publishing rules: `published_at` is set once on first publish and never reset;
a cover image is required before publish; `views_count` is excluded from
conformance normalization but tested separately.

## 3. Conformance normalization

Comparisons ignore runtime `created_at`/`updated_at`, `password_hash`,
CSRF/session tokens, and `views_count`. Everything else — DB rows, DOM after
hydration, and behavior — must match across stacks.
