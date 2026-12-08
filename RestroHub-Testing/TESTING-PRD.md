# RestroHub Automation Testing: Product Requirements

Status: draft, docs only (no code yet). Companion: `TechStack.md`.

## 1. Purpose

An automated test project for the Restroly (RestroHub) platform with **two independent tracks** that share inputs and conventions but have separate tools, runs and reports:

- **Track A, UI browser tests (Playwright):** drives a real browser through every user-facing flow with edge cases (sections 5 and 6).
- **Track B, backend API and load tests (Apache JMeter):** exercises the REST API directly for functional correctness, security rules, and performance (section 13).

A tester supplies **super admin credentials** and the URLs; each track signs in, runs, and writes its own report. Both run against local dev or staging, never production.

## 2. Scope

In scope:
- Track A: everything a person can do in the browser, across the super admin, admin (owner), manager, staff and customer (public) experiences, on desktop and mobile viewports, in light and dark themes.
- Track B: every public (`/api/v1/**`) and secured (`/secure/api/**`) REST endpoint, role permissions, tenant isolation, validation, error contract, and baseline load.

Separation rule: Track A tests never call REST endpoints to assert behaviour (they only observe browser requests); Track B never opens a browser. Backend JUnit tests stay as they are.

Out of scope:
- Penetration testing beyond the smoke-level security checks in 13.6; stress tests against shared or staging environments without owner approval.
- Third-party services (Google OAuth, Cloudinary, UPI apps): the browser boundary is stubbed or the flow is stopped at the hand-off.

In Track A the browser's own network layer may be observed (to detect a failed request, a redirect to `/login`, or a console error) but never used as the thing under test.

## 3. Inputs

| Input | Env var | Required | Notes |
|---|---|---|---|
| Super admin email | `RH_SA_EMAIL` | yes | Never stored in the repo |
| Super admin password | `RH_SA_PASSWORD` | yes | Env or git-ignored `.env`; masked in logs, traces and reports |
| Frontend base URL | `RH_WEB_URL` | Track A | e.g. `http://localhost:3001` |
| API base URL | `RH_API_URL` | Track B | e.g. `http://localhost:8181/restroly` (no `/api/v1`) |
| Suite | `RH_SUITE` | no | `smoke` (default), `regression`, `full` |
| Browsers | `RH_BROWSERS` | no | Track A: `chromium` (default), `firefox`, `webkit` |
| Load profile | `RH_LOAD` | no | Track B: `none` (default), `baseline`, `soak`; load runs need explicit opt-in |
| Virtual users / duration | `RH_USERS`, `RH_DURATION` | no | Track B load profiles |
| Allow writes | `RH_ALLOW_WRITES` | no | Default true on localhost; explicit elsewhere |
| Password for created users | `RH_TEST_USER_PASSWORD` | no | Random if absent |

Startup checks: fail fast if a required input is missing, the web URL (Track A) or API health endpoint `/actuator/health` (Track B) is not reachable and `UP`, or the host is not on the allow-list (`localhost` plus `RH_ALLOWED_HOSTS`).

## 4. Actors and bootstrap

Actors: SUPER_ADMIN, ADMIN (restaurant owner), MANAGER, STAFF, anonymous customer.

Only the super admin credential is given. Track A uses the **super admin UI** to create the throwaway restaurant, branch, role assignments and test users (names prefixed `autotest-<runid>`), then logs in as each actor through the login page. Cleanup also goes through the UI (deactivate or delete). A `sweep` command removes leftovers from crashed runs the same way. Track B bootstraps and cleans up through the super admin API in its own setup/teardown thread groups, using the same `autotest-<runid>` prefix.

## 5. Conventions for every flow

Each flow below is tested for: the happy path, then the edge cases listed. Unless stated otherwise every flow also checks:
- Errors show one consistent, friendly message ("Something went wrong. Please try again."), never raw exception text or a stack trace.
- A business error (validation, forbidden, conflict) never logs the user out or redirects to `/login`; only a genuinely expired session does.
- Double-click on submit creates one record, not two; the button shows a busy state.
- Browser back/forward, refresh mid-flow, and a second tab keep state sane.
- Required-field, whitespace-only, max-length, emoji/unicode, and script-like input (`<script>`, quotes) are handled and rendered inert.
- Loading, empty, and error states are present and readable.
- Offline or slow network (throttled / request aborted) shows an error and recovers on retry.

Priority: P0 blocks release, P1 should pass, P2 nice to have.

## 6. Flows and edge cases

### 6.1 Login and session (P0)
- Happy: valid login per role lands on that role's page (ADMIN to dashboard, SUPER_ADMIN to admin area, customer to menu), not the marketing site.
- Wrong password, unknown email, empty fields, whitespace around email, upper-case email, very long input: inline message, stays on `/login`, no redirect loop.
- Password field show/hide; Enter submits; paste works; password manager autofill.
- Locked-out or deactivated user sees a clear message.
- Direct URL to a protected page while logged out redirects to login and returns to the original page after login.
- Logout clears session; back button after logout does not show protected content.
- Expired or deleted token (cleared in storage mid-session): next action sends the user to login with a message.
- Open two tabs: logout in one is reflected in the other on next action.
- Role tries a URL it should not see (e.g. STAFF opens `/admin/role-management`): clear "not allowed" screen or redirect, no data flash.
- Forgot password: valid and unknown email both show the same neutral message; link validation.
- Registration request: duplicate email, weak password, missing fields, success confirmation.
- Google sign-in button: renders, click opens the stubbed hand-off, cancel returns cleanly.

### 6.2 Profile and change password (P0/P1)
- Edit name/phone: validation, save, persists after refresh, cancel discards.
- Change password: wrong current password gives an inline message and stays logged in; mismatched confirmation; too short/weak; same as old; success then logout/login with the new password works and old one fails.
- Fields keep focus while typing (regression); show/hide per field; browser autofill does not scramble fields.
- Profile Overview numbers match the dashboard values for the selected branch and update when the branch changes.

### 6.3 Super admin area (P0)
- Registration requests: list, approve, reject, empty state, refresh, approving twice, rejecting an already-approved item.
- Role management: assign each role to a user per restaurant, change role, remove role, assigning a role to a non-existent or duplicate user, last-admin removal guard, search and filters, stat cards match list counts.
- Subscription management: tabs swipe/scroll on mobile; change plan up and down; plan without end date; invalid dates; change is reflected in the owner's account.
- Created restaurant/branch appears for the owner after next login and is invisible to other tenants.
- Non-super-admin cannot reach any of these screens.

### 6.4 Restaurant, branch and tables (P0/P1)
- Create/edit/deactivate branch; duplicate names; very long names; special characters.
- Branch selector in the header: switching changes dashboard, orders, menu, tables; selection persists across refresh; long branch names truncate without overlapping the arrow; single-branch owner sees no confusing empty selector.
- Tables: add, edit, delete, duplicate number, zero/negative/decimal capacity, bulk add, QR code displays and downloads, delete a table that has an open order.
- Free-plan limits (branch/table caps) show an upgrade message, not a crash.

### 6.5 Menu, categories and food (P0)
- Create menu, edit it (the "Update Menu" button must save and stay on the page), delete it.
- **Known issue (documented, expected-fail):** re-creating a menu on a branch whose menu was soft-deleted returns 409 (`agent/KNOWN_ISSUES.md`). Test is tagged `@expected-fail` and flips to a visible alert once fixed.
- Categories: add, rename, reorder, delete with foods inside, duplicate name, empty name.
- Food items: add with/without image, price 0, negative, decimals, huge values, comma/locale formats, veg/non-veg flags, availability toggle, edit, delete, search, filter.
- Image upload: wrong file type, oversize file, cancel mid-upload, upload failure shows a message (Cloudinary stubbed).
- Category sidebar becomes a swipeable chip row on mobile.

### 6.6 Orders, kitchen and dashboard (P0)
- Admin custom order: add items, quantities (0, negative, very large), remove items, empty cart submit blocked, table required/optional, notes with special characters; success creates one order and **never redirects to login**; failure shows the generic message.
- Order lifecycle: pending to preparing to ready to served/completed, cancel, invalid backward moves are blocked, two users changing the same order at once.
- Live updates: a customer order appears on the admin dashboard and kitchen view without refresh (WebSocket); reconnect after network drop.
- Search and filter chips (placeholder text, chips do not shrink on mobile); empty result state.
- Dashboard stat cards: values, zero state, 2-column mobile layout.
- Kitchen display: ages shown sensibly (no absurd values such as "17910m" from stale data), sort order.
- Order totals shown in the UI equal the sum of items; currency formatting consistent.

### 6.7 Subscription, plans and upgrade gates (P0)
- Owner without an active plan is treated as Free: no error page; website builder opens.
- Free plan picks a non-default template or theme: clear upgrade message with a path to plans, selection not applied.
- Paid plan can pick premium templates; downgrade re-locks them.
- Plan status/expiry displays correctly; expired plan behaviour.

### 6.8 Website builder and preview (P1)
- Template and theme selection, publish/unpublish, unsaved-changes prompt on leave.
- Preview iframe loads with the restaurant's data (URL-safe slug, e.g. `kashis-cafe`); restaurant name with spaces, apostrophes, unicode, or only symbols yields a valid slug; unknown slug shows the fallback, not a blank page.
- Preview navigation: Home, About, Menu, Gallery, Reservations, Contact scroll to their sections; logo click does not navigate away from the preview.
- Add to cart in preview: add, increase, decrease to zero removes, view order, cart persists on refresh within the session, empty cart state.
- Desktop/tablet/mobile preview toggles resize correctly.

### 6.9 Public customer site and ordering (P0)
- Open via QR URL: menu loads for the right branch/table; invalid or deactivated table, unknown branch, unpublished site all show a friendly page.
- Browse, search, filter by category, view item details, add to cart, change quantity, remove.
- Place order: empty cart blocked, double-tap submit, offline during submit, price changed between add and submit, item becomes unavailable, order confirmation and status tracking.
- Service requests (call waiter, bill): sent once, rate-limited feedback.
- UPI payment link: renders, opens the hand-off, invalid VPA shows an error.
- Reservations form: past date, invalid phone/email, party size limits.
- Language/currency formatting consistent.

### 6.10 Cross-tenant and role visibility (P0)
Verified through the UI only:
- Owner A never sees tenant B's restaurants, branches, orders, menus or users in any list, selector, search or URL (typing B's ids into the address bar shows a not-allowed or empty state).
- MANAGER and STAFF: forbidden buttons are hidden or disabled and forced URLs are refused; STAFF cannot create or edit menu items; STAFF sees the kitchen/order status screens.
- Role change by super admin takes effect after the user's next login.

### 6.11 Responsive and touch (P1)
- Viewports 320, 360, 390, 768, 1024, 1280, 1920; portrait and landscape.
- No horizontal scroll on any page; no clipped or overlapping text (branch select, headers, buttons).
- Touch emulation: interactive controls are at least 44 px; tabs, chip rows and tables scroll by swipe; mobile menu opens and closes; sticky header does not cover content.
- Text zoom 200% and long translations/long names do not break layouts.

### 6.12 Dark mode and theming (P1)
- Toggle on login, public pages, admin and customer site; choice persists across refresh and login; respects system preference on first visit.
- Light/dark screenshot baselines for key screens; no unreadable text, borders or washed panels in dark mode.

### 6.13 Accessibility (P1)
- Automated scan on every major page, zero serious or critical violations (WCAG 2.1 AA).
- Keyboard-only run of login, menu create, custom order: logical tab order, visible focus, Esc closes modals, focus trapped and returned.
- Form fields have labels; errors are announced; colour contrast checked in both themes.

### 6.14 Browser robustness (P2)
- Chromium, Firefox, WebKit; mobile Chrome and Safari emulation.
- Console errors and unhandled promise rejections fail the test unless allow-listed.
- Cookies/localStorage disabled, very slow 3G, tab suspended and resumed.

## 7. Test data and cleanup

- All created data tagged `autotest-<runid>`; global teardown deletes it through the UI; `sweep` handles leftovers.
- Tests never edit pre-existing data; no production data or real customer details in fixtures.

## 8. Reporting

- HTML report, JUnit XML and JSON summary in `reports/<runid>/`.
- Every failure includes screenshot, video, trace and console log with secrets redacted (passwords, tokens, auth headers).
- Findings carry severity (Critical/High/Medium/Low), the step that failed, and a suggested area (frontend, backend).
- Exit code non-zero on any P0 failure.
- A coverage table maps each flow in section 6 to its tests and marks gaps.

## 9. Quality bar for the tests

- Independent, parallel-safe, no fixed sleeps, role-based locators, page objects for every screen.
- Flaky tests are quarantined with a ticket reference and fixed; at most 1 retry in CI and a pass-on-retry is flagged flaky.
- Known open bugs are `@expected-fail`, never silently skipped.

## 10. Milestones

1. Skeleton: env validation, browser launch, super admin login, report output.
2. Bootstrap through the UI (restaurant, branch, users) with cleanup.
3. P0 flows: login/session, role visibility, menu, orders, subscription gates, public ordering.
4. Edge-case packs for each flow (section 5 list plus per-flow items).
5. Responsive, dark mode, accessibility, cross-browser.
6. Track B: JMeter skeleton (env, login, health, report), then functional plans, then role/tenant matrix, then load profiles (section 13).
7. CI pipeline for both tracks, nightly full run, flaky dashboard.

## 11. Risks

- Super admin credential exposure: env-only input, redaction everywhere, host allow-list, writes refused on unlisted hosts.
- UI-only bootstrap is slower than API seeding: mitigated by reusing saved login state per role and creating shared fixtures once per run.
- UI text/structure changes: role-based locators and page objects contain the breakage.
- Real-time and payment hand-offs are hard to assert: stubbed at the browser boundary and documented.
- Load tests can disturb shared environments: load profiles are opt-in, capped, and refused on non-allow-listed hosts.

## 12. Acceptance criteria

- With only the super admin credentials and the web URL set, `smoke` finishes in under 10 minutes and produces a report.
- Every flow in section 6 has a happy-path test and its listed edge cases are either automated or recorded as a tracked gap.
- No secrets appear in logs, traces, videos or reports.
- A second consecutive run passes without manual cleanup.
- Track B: `RH_API_URL` plus the credentials are enough to run the functional suite and produce a JMeter HTML dashboard; every secured endpoint has a role-matrix row and an error-contract check.

## 13. Track B: backend API and load tests (JMeter)

Separate project area, separate run, separate report. Same inputs (section 3), same safety rules (allow-list, redaction, tagged data).

### 13.1 Approach
- Apache JMeter test plans (`.jmx`) executed in non-GUI mode; the GUI is only for authoring.
- Modular plans: one Test Fragment per feature, included from a master plan, so functional, regression and load runs reuse the same requests.
- Data-driven: users, roles and expected results live in CSV files; no values hard-coded in plans.
- Credentials come from environment variables and are never written into `.jmx`, CSV or logs.
- Plans are organised as setup thread group (login, tenant/user bootstrap), test thread groups (per feature), and teardown thread group (delete tagged data).

### 13.2 Auth and session (P0)
- Login per role returns a token; token is extracted once per thread and reused in an `Authorization` header.
- Wrong password, unknown user, empty body, malformed JSON, oversize payload: expected status and an error body with no stack trace.
- Missing, malformed, tampered and expired token: documented behaviour (this app returns 403, not 401, for unauthenticated requests).
- Change password: wrong current password returns 400; correct one succeeds and the old password then fails.
- Refresh token flow and logout/invalidations.

### 13.3 Role and permission matrix (P0)
- Data-driven matrix: rows are role x endpoint x method, expected 2xx or 403, derived from `security/Permission` and `SecurityConfig`.
- Mutations on `/secure/api/**` are rejected for STAFF; `/secure/api/v1/admin/**` only for SUPER_ADMIN.
- A forbidden call changes nothing (verified by a follow-up read).

### 13.4 Tenant isolation (P0)
- Admin of tenant A requests tenant B's restaurant, branch, order, menu, table, UPI link, service request and site by id: expects 403 or 404, never data.
- Id guessing: sequential, zero, negative, non-numeric, very large ids.
- List endpoints return only the caller's tenant.

### 13.5 Functional contract per feature (P0/P1)
For each feature (auth, user, restaurant, branch, table, category, food, menu, order, payment/UPI link, subscription, site/template, audit, dashboard stats, public site and public menu):
- Create, read, update, delete happy paths with schema assertions (JSON Path / JSON Schema), correct status codes, and `BigDecimal`-safe money fields.
- Validation: missing required fields, wrong types, boundary and negative values, duplicates, too-long strings, unicode and script-like text, SQL-like strings (no 500).
- Business rules: server-computed order totals ignore tampered client amounts; subscription with no plan returns 404 (not 500); free plan on premium template returns 403 "Upgrade required"; menu re-create after soft delete returns 409 (`@expected-fail`, see `agent/KNOWN_ISSUES.md`); soft-deleted records are not returned.
- Idempotency and concurrency: duplicate POST, parallel updates to the same order.
- Pagination, sorting and filtering parameters; empty results.
- Error contract: consistent JSON error shape (timestamp, status, error, message), correct content type, no internal details.
- Audit: role changes, plan changes and UPI VPA changes create an audit record.

### 13.6 Security smoke (P1)
- Security headers present, CORS allows only configured origins and rejects others, no verbose errors, no sensitive fields (password hash, tokens) in responses, rate of 5xx on fuzzed input is zero.

### 13.7 WebSocket (P2)
- STOMP connect to `/ws` with and without a token, subscribe to `/topic` for the caller's tenant only, order event arrives after an order is created (JMeter WebSocket sampler plugin).

### 13.8 Load and performance (P1/P2, opt-in)
- Profiles: `baseline` (steady low load for the main read paths), `soak` (longer run to spot leaks), and a ramp test for ordering (public menu read, add order, status update).
- Default thresholds on dev data (informational, tunable): error rate under 1%, p95 under 800 ms for reads and 1500 ms for writes, no growth in response time across the soak.
- Think times and realistic mixes (mostly reads, fewer orders); data created by load runs is tagged and cleaned up.
- Server-side watch during runs: DB connections, memory, and GC are noted in the report when available.

### 13.9 Reporting
- JTL results, JMeter HTML dashboard, and a JUnit-style XML summary in `reports/api/<runid>/`.
- Failed assertions list request, response status and redacted body; tokens and passwords are stripped from JTL and logs.
- Exit code non-zero on any P0 assertion failure or if a load threshold is breached when thresholds are set to enforce.

### 13.10 Acceptance criteria (Track B)
- Functional suite runs with only `RH_API_URL`, `RH_SA_EMAIL`, `RH_SA_PASSWORD` and finishes in under 10 minutes.
- Every secured endpoint appears in the role matrix and has an error-contract check.
- No secrets in plans, CSVs, JTL, logs or reports; a second run passes without manual cleanup.
- Load profiles refuse to start against hosts not on the allow-list.

## 14. Open questions

1. Load tests on staging: may Track B load profiles ever run against staging, and what thresholds are agreed (error rate, p95 for reads and writes)? Until answered they run on local dev only.
2. WebSocket checks: is the JMeter WebSocket Samplers plugin acceptable, or should WebSocket and live-update checks stay in the UI track (Track A) only? Until answered 13.7 is optional (P2).
3. Staging: what is the staging URL, and does a dedicated test super admin exist there?
4. Third-party stubs: are Cloudinary and Google OAuth stubbed at the network layer (assumed yes)?
5. Visual baselines: stored in the repo or in CI artifact storage?
