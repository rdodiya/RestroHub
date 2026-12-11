# Track A: Playwright UI Browser Tests Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build the Track A browser suite (Playwright) that signs in with only super admin credentials, bootstraps a throwaway tenant through the UI, runs the section 6 flows, and writes a redacted report; it can also run "live" (headed, human watching or taking over).

**Architecture:** A self-contained Node project in `RestroHub-Testing/playwright/`, separate from Track B (`RestroHub-Testing/api-jmeter/`). Config and safety checks run in a Playwright `globalSetup`; a one-time `setup` project creates the `autotest-<runid>` tenant and users through the super admin UI and saves a `storageState` per role; spec files then reuse those states. Page objects wrap every screen; specs use only role-based locators. A custom reporter adds the severity/area findings and the flow coverage table.

**Tech Stack:** `@playwright/test` (TypeScript), `@axe-core/playwright`, `dotenv`, Node 18+ (matches TechStack prerequisite). No other dependencies. No `fetch`/REST calls to the app in specs (separation rule); only `page.on('response'|'console')` observation.

**Spec:** `RestroHub-Testing/TESTING-PRD.md` (sections 1-12, Track A only; section 13 is Track B and out of scope). Product context: `agent/PRD.md`, `agent/TechStack.md`, `agent/KNOWN_ISSUES.md`.

## Global Constraints

- Inputs (env, never stored in repo): `RH_SA_EMAIL`, `RH_SA_PASSWORD` required; `RH_WEB_URL` required; `RH_SUITE` = `smoke` (default) | `regression` | `full`; `RH_BROWSERS` = `chromium` (default) | `firefox` | `webkit`; `RH_ALLOW_WRITES` (default true on localhost, explicit elsewhere); `RH_TEST_USER_PASSWORD` (random if absent); `RH_ALLOWED_HOSTS` (extends allow-list `localhost`).
- Fail fast at startup if: a required input is missing, `RH_WEB_URL` is unreachable, or host is not on the allow-list. Writes refused on unlisted hosts.
- All created data named `autotest-<runid>`; cleanup via the UI in global teardown; `npm run sweep` removes leftovers from crashed runs via the UI. Tests never edit pre-existing data.
- Passwords, tokens and auth headers are redacted from logs, traces, reports. Traces/videos must not capture typed secrets (see Task 2).
- Reports in `reports/<runid>/`: HTML, JUnit XML, JSON summary. Exit code non-zero on any P0 failure. At most 1 retry in CI; pass-on-retry is flagged flaky.
- No fixed sleeps; role-based locators; one page object per screen; tests independent and parallel-safe.
- Known open bugs are tagged `@expected-fail` (Playwright `test.fail()`), never skipped. Priority tags `@p0 @p1 @p2`; suite tags `@smoke @regression`.
- Third parties (Google OAuth, Cloudinary, UPI apps) stubbed at the network layer via `page.route`; UPI flow stops at the hand-off.
- `smoke` must finish in < 10 minutes with only super admin creds + web URL.
- Local reference env: web `http://localhost:3000` (Vite may pick the next port), API `http://localhost:8181/restroly`. Dev seed users (`agent` CLAUDE.md: password `Test@1234`) exist locally but the suite must NOT depend on them; it only uses the super admin env creds.

## Facts found in the code that shape the tests

- Routes (`RestroHub-FrontEnd/src/routes/index.jsx`): public `/login /register /verify-email /forgot-password`; customer `/Restrohub/:restaurantName/:branchId` (+ `?tableNumber=`); admin `/admin/{dashboard,menus,orders,store/branches,store/branches/:branchId/tables,marketing/website,upi-links,subscriptions,registration-requests,help-support,kds,role-management,profile}`.
- Login form: inputs `name="username"` (placeholder "Enter email or username") and `name="password"`; show/hide button `aria-label` "Show password"/"Hide password"; dark toggle `aria-label="Toggle dark mode"`; checkbox `rememberMe`.
- `AdminRoute` (role-management) currently allows `ADMIN` and `SUPER_ADMIN`, redirects others to `/unauthorized`, and `/unauthorized` has no route (falls to `NotFound`). PRD says role management is SUPER_ADMIN-only. Task 9 pins the PRD behaviour; if it fails it is a real finding, tag `@expected-fail` with a reference, do not silently loosen the test.
- Known issue to encode: re-create menu after soft delete returns 409 (`agent/KNOWN_ISSUES.md`). Tag `@expected-fail`.
- Free-plan template restriction and 403 `UPGRADE_REQUIRED` exist server-side; UI path is `/admin/marketing/website`.
- "Live" interaction: the user watches and may take over, so a `RH_LIVE=1` mode is part of the plan (Task 3), not an afterthought. **Assumption:** "user will interact live" means a human runs the suite headed, may supply credentials interactively, and may pause at a step. If you meant something else (e.g. a live customer on a real device), say so before Task 3.

## Review Focus

1. Secrets leaking into trace/video/HTML report (typed password in login, `storageState` JSON containing JWT). Test: scan `reports/<runid>/` and `.auth/` for `RH_SA_PASSWORD` value and JWT-shaped strings; `.auth/` is git-ignored.
2. Double-submit on create (menu, table, order) creating two records. Test: double-click submit, assert exactly one row.
3. A business error (409/403/400) redirecting to `/login` (the "Update Menu redirects to login" regression class). Test: shared `assertNoLoginRedirect(page)` after every failing submit.
4. Crashed run leaving data that breaks the second run. Test: run twice back to back; `sweep` finds zero leftovers.
5. Slug / unicode / script-like names (`<script>`, apostrophes, emoji) breaking lists, preview iframe, or leaking executable HTML. Test: restaurant/food names from a shared `nasty` fixture rendered inert (no dialog event, text visible literally).

## File Structure (all under `RestroHub-Testing/playwright/`)

```
package.json, tsconfig.json, playwright.config.ts, .env.example, .gitignore (.env, .auth/, reports/, test-results/)
src/config/env.ts            # parse+validate env, allow-list, suite, runid (pure, unit-tested)
src/config/redact.ts         # redact(text) for secrets/JWTs (pure, unit-tested)
src/support/globalSetup.ts   # startup checks, runid, health probe
src/support/globalTeardown.ts# UI cleanup of autotest-<runid>
src/support/sweep.ts         # CLI: remove autotest-* leftovers via UI
src/support/fixtures.ts      # test.extend: role pages, consoleGuard, assertNoLoginRedirect, nasty data
src/support/stubs.ts         # Cloudinary, Google OAuth, UPI route stubs
src/support/live.ts          # RH_LIVE helpers (headed, slowMo, pause)
src/support/reporter.ts      # severity/area findings + coverage table
src/pages/*.ts               # one page object per screen (Login, Dashboard, Menus, Orders, Kds, Branches, Tables, Website, Roles, Registrations, Subscriptions, Profile, CustomerMenu, Landing/Register/Forgot)
tests/setup/bootstrap.setup.ts   # creates tenant + users via super admin UI, saves .auth/<role>.json
tests/<flow>/*.spec.ts           # one folder per PRD flow 6.1..6.14
coverage/flows.json              # flow -> test ids -> status, drives the coverage table
```

## Milestones and tasks

Tasks map to TESTING-PRD section 10 milestones 1-5 and 7 (Track A part). Milestone 6 is Track B, excluded.

### Task 1: Project skeleton and env validation (M1)

**Files:** Create `package.json`, `tsconfig.json`, `playwright.config.ts`, `.env.example`, `.gitignore`, `src/config/env.ts`, `src/config/env.test.ts`.

**Interfaces:**
- Produces: `loadEnv(raw: NodeJS.ProcessEnv): Env` where `Env = { saEmail; saPassword; webUrl: URL; suite: 'smoke'|'regression'|'full'; browsers: ('chromium'|'firefox'|'webkit')[]; allowWrites: boolean; testUserPassword: string; allowedHosts: string[]; runId: string; live: boolean }`. Throws `EnvError` with the list of problems (all problems at once, never echoing secret values).

- [x] **Step 1: Write failing tests** in `env.test.ts` (Node `node --test` via `tsx`): missing `RH_SA_EMAIL` throws and message names the var but not any value; `RH_WEB_URL=https://example.com` without `RH_ALLOWED_HOSTS` throws "host not allowed"; `http://localhost:3001` passes; `allowWrites` defaults true on localhost, false elsewhere even when allowed host; `RH_SUITE=bogus` throws; `runId` matches `/^[a-z0-9]{8}$/`; `testUserPassword` generated when absent and satisfies upper+lower+digit+symbol, length >= 12.
- [x] **Step 2:** Run `npx tsx --test src/config/env.test.ts`. Expected: FAIL (module missing).
- [x] **Step 3:** Implement `loadEnv` in `src/config/env.ts` with plain TypeScript (no zod). Add `npm i -D @playwright/test @axe-core/playwright dotenv tsx typescript` and `npx playwright install` per `RH_BROWSERS`. `playwright.config.ts` reads `loadEnv`, defines projects `setup` (testMatch `tests/setup/*.setup.ts`) and one project per browser depending on `setup`, `reporter` list (html, junit, json into `reports/<runid>/`), `retries: process.env.CI ? 1 : 0`, `trace: 'retain-on-failure'`, `video: 'retain-on-failure'`, `screenshot: 'only-on-failure'`, `grep` built from `RH_SUITE` (smoke: `@smoke`; regression: `@smoke|@regression`; full: all).
- [x] **Step 4:** Run the same command. Expected: PASS.
- [x] **Step 5:** Commit `feat(testing): playwright skeleton and env validation`.

### Task 2: Redaction and report plumbing (M1)

**Files:** Create `src/config/redact.ts`, `src/config/redact.test.ts`, `src/support/reporter.ts`; modify `playwright.config.ts`.

**Interfaces:**
- Produces: `redact(input: string, secrets: string[]): string` replacing each secret and any JWT-shaped token (`eyJ...\.....\.....`) and `Authorization: Bearer ...` with `[REDACTED]`. `reporter.ts` default-exports a Playwright `Reporter` that writes `reports/<runid>/findings.json` (`{ test, flow, priority, severity, step, area: 'frontend'|'backend' }`) and `coverage.md` from `coverage/flows.json`.

- [x] **Step 1: Write failing tests:** `redact('pw=Hunter2!x', ['Hunter2!x'])` has no `Hunter2`; a JWT string and `Bearer abc.def.ghi` are masked; empty secrets array does not throw; a secret that is a regex metacharacter string (`a+b(`) is still masked.
- [x] **Step 2:** Run `npx tsx --test src/config/redact.test.ts`. Expected: FAIL.
- [x] **Step 3:** Implement `redact` (escape secrets before building the regex). Reporter: severity from priority tag (`@p0` Critical/High, `@p1` Medium, `@p2` Low); area `backend` if the failing step's last observed response status >= 500, else `frontend`. Post-run, scrub `reports/<runid>` text files (html, json, xml) with `redact`; videos/traces cannot be scrubbed so the login page object must type the password via `fill` only and tests for login use the `@sensitive` tag which sets `trace: 'off', video: 'off'` for that file.
- [x] **Step 4:** Run tests. Expected: PASS. Add a review-focus test later in Task 4 for the full report scan.
- [x] **Step 5:** Commit `feat(testing): redaction and findings reporter`.

### Task 3: Startup checks, super admin login, live mode (M1)

**Files:** Create `src/support/globalSetup.ts`, `src/support/live.ts`, `src/pages/LoginPage.ts`, `tests/smoke/superadmin-login.spec.ts`.

**Interfaces:**
- Consumes: `loadEnv` (Task 1).
- Produces: `LoginPage` with `goto()`, `login(email, password)`, `expectLoggedInAs(role)`, `errorMessage(): Locator`. `live.ts`: `liveStep(page, label)` that, when `RH_LIVE=1`, logs the label and awaits `page.pause()` only if `RH_LIVE_PAUSE=1`; config adds `headless:false, launchOptions.slowMo = 250` when `RH_LIVE=1` and forces `workers: 1`.

- [x] **Step 1: Write failing test** `superadmin-login.spec.ts` tagged `@smoke @p0 @sensitive`: logs in with env creds, expects URL `/admin/dashboard` (or the admin area) and a visible role-based nav landmark; a second test enters a wrong password and expects an inline message while URL stays `/login`.
- [x] **Step 2:** Run `npx playwright test tests/smoke --project=chromium`. Expected: FAIL (no LoginPage yet).
- [x] **Step 3:** Implement `LoginPage` using `getByPlaceholder('Enter email or username')`, `getByPlaceholder('Enter your password')`, `getByRole('button', { name: /sign in|login/i })` (confirm the exact button label in `Login.jsx` while implementing). `globalSetup` calls `loadEnv`, probes `RH_WEB_URL` with a plain HTTP GET (reachability only, not an app assertion), exits with a clear message otherwise. Live mode: if `RH_SA_EMAIL`/`RH_SA_PASSWORD` are absent and `RH_LIVE=1` and stdin is a TTY, prompt once (password not echoed) and keep in memory only.
- [x] **Step 4:** Run with local app up. Expected: PASS; `reports/<runid>/index.html` exists.
- [x] **Step 5:** Commit `feat(testing): startup checks, login page object, live mode`.

### Task 4: Bootstrap tenant and users through the UI, plus cleanup (M2)

**Files:** Create `tests/setup/bootstrap.setup.ts`, `src/support/globalTeardown.ts`, `src/support/sweep.ts`, `src/pages/{RegistrationsPage,RolesPage,BranchesPage,SubscriptionsPage}.ts`, `src/support/fixtures.ts`; add `npm run sweep`.

**Interfaces:**
- Produces: fixtures `asRole(role: 'SUPER_ADMIN'|'ADMIN'|'MANAGER'|'STAFF'): Promise<Page>` using `.auth/<role>.json`; `tenant: { restaurantName; branchName; branchId; slug; users: Record<Role,{email;password}> }` written to `.auth/tenant.json`; a second tenant `tenantB` (owner only) for isolation tests.
- Flow (document the real UI order while implementing, then freeze it): create users through `/register` (+ approve in `/admin/registration-requests` as super admin) -> create restaurant/branch via the super admin screens -> link user+restaurant+branch+role in `/admin/role-management` -> log in as each actor and save state. Names `autotest-<runid>-<role>@...` (use a reserved non-deliverable domain, e.g. `example.test`).

- [x] **Step 1: Write failing test:** setup project asserts each of the four actors can log in and lands on a role-appropriate page; teardown test (`tests/setup/cleanup.check.spec.ts`, `@smoke`) asserts after `sweep` zero `autotest-` rows remain in registrations, roles and branches lists.
- [x] **Step 2:** Run `npx playwright test --project=setup`. Expected: FAIL.
- [x] **Step 3:** Implement page objects and bootstrap; teardown deactivates/deletes through the UI in reverse order and tolerates already-missing items; `sweep` filters list search by `autotest-` and removes everything matching (never anything else).
- [x] **Step 4:** Run twice in a row, then `npm run sweep`. Expected: both runs PASS with no manual cleanup; sweep reports 0 leftovers. Also add the secrets-scan test (Review Focus 1): after a run, grep `reports/` and `.auth/` text for the password value; expect 0 hits outside `.auth` JWTs, and `.auth` is git-ignored (`git check-ignore .auth/x`).
- [x] **Step 5:** Commit `feat(testing): UI bootstrap, teardown and sweep`.

### Task 5: Shared fixtures: console guard, no-login-redirect, nasty data, stubs (M3 prerequisite)

**Files:** Modify `src/support/fixtures.ts`; create `src/support/stubs.ts`, `src/support/nasty.ts`.

**Interfaces:**
- Produces: auto fixture `consoleGuard` failing a test on `console.error`/`pageerror`/unhandled rejection unless message matches an allow-list in `src/support/allowlist.ts`; `assertNoLoginRedirect(page)` (URL not `/login`, no login form visible); `expectGenericError(page)` (asserts text "Something went wrong. Please try again." and absence of `Exception`, `at com.`, `stack`); `nasty: string[]` (`<script>alert(1)</script>`, `' OR 1=1 --`, `"quoted"`, emoji, RTL text, 300-char string, whitespace-only); `stubs.cloudinary(page)`, `stubs.googleOAuth(page)`, `stubs.upi(page)` via `page.route`.

- [ ] **Step 1: Write failing tests:** a tiny spec against `/login` that injects a `console.error` and expects the guard to fail it (use `test.fail()`), and one that renders each `nasty` string into the login email field and asserts no `dialog` event fires.
- [ ] **Step 2:** Run. Expected: FAIL.
- [ ] **Step 3:** Implement. Allow-list starts empty; every entry needs a comment with a reason.
- [ ] **Step 4:** Run. Expected: PASS.
- [ ] **Step 5:** Commit `feat(testing): shared fixtures and stubs`.

### Task 6: P0 flows, login/session and role visibility (M3, flows 6.1, 6.3, 6.10)

**Files:** Create `tests/login-session/*.spec.ts`, `tests/superadmin/*.spec.ts`, `tests/role-visibility/*.spec.ts`, page objects as needed, update `coverage/flows.json`.

Test names (each `@p0`, mark `@smoke` for the first of each group):
- `6.1`: happy login per role lands on role page; wrong password / unknown email / empty fields / padded and upper-case email / 1000-char input stay on `/login` with inline message and no redirect loop; show/hide password; Enter submits; protected URL while logged out redirects to `/login` and returns to the original page after login; logout then browser Back shows no protected content; clearing token from `localStorage` mid-session sends the next action to login with a message; two tabs: logout in tab 1, next action in tab 2 lands on login; STAFF opening `/admin/role-management` is refused with no data flash; forgot-password shows the same neutral message for known and unknown email; register: duplicate email, weak password, missing fields, success confirmation; Google button renders and click hits the stub, cancel returns cleanly.
- `6.3`: registration requests list/approve/reject/empty/approve-twice; role assignment per role, change, remove, duplicate, non-existent user, last-admin guard, search/filter, stat cards equal list counts; non-super-admin cannot reach the three screens.
- `6.10`: owner A cannot see tenant B's restaurants/branches/orders/menus/users via lists, selectors, search; typing B's ids into `/admin/store/branches/<B-branchId>/tables` shows not-allowed or empty (never B's data); MANAGER/STAFF forbidden controls hidden or disabled and forced URLs refused; STAFF cannot create/edit menu items but sees kitchen/orders; role change takes effect after next login.

- [ ] **Step 1:** Write the group's specs against page objects (failing because pages or behaviour are missing).
- [ ] **Step 2:** Run `npx playwright test tests/login-session --project=chromium`. Expected: FAIL.
- [ ] **Step 3:** Implement the missing page-object methods. A product defect (e.g. `AdminRoute` letting `ADMIN` into role-management against the PRD, `/unauthorized` rendering `NotFound`) is NOT fixed here: tag the test `@expected-fail` with the finding id and list it in the final summary.
- [ ] **Step 4:** Run the three folders. Expected: PASS except tagged expected-fails, which must show as "expected failure" in the report.
- [ ] **Step 5:** Commit per folder: `test(ui): login and session flows`, etc.

### Task 7: P0 flows, menu, orders, kitchen, subscription gates, public ordering (M3, flows 6.5, 6.6, 6.7, 6.9)

**Files:** Create `tests/menu/`, `tests/orders/`, `tests/subscription/`, `tests/public-ordering/`, page objects `MenusPage`, `OrdersPage`, `KdsPage`, `WebsitePage`, `CustomerMenuPage`.

Key tests (`@p0`):
- Menu: create, edit (**"Update Menu" saves and stays on the page, never goes to `/login`**), delete; `@expected-fail` "re-create menu on branch after soft delete returns 409 (KNOWN_ISSUES.md)" asserts a visible alert and no modal hang; categories add/rename/reorder/delete-with-foods/duplicate/empty; food price 0, negative, decimal, huge, locale formats, availability toggle; image upload wrong type/oversize/failure via Cloudinary stub.
- Orders: admin custom order (qty 0/negative/huge, empty cart blocked, special-character notes) creates exactly one order (double-click guard) and never redirects to login; lifecycle Pending -> Preparing -> Ready -> Billed, Cancel, invalid backward move blocked; totals equal the sum of line items; live update: customer places an order in a second context and it appears on dashboard and KDS without reload; offline then reconnect via `context.setOffline`; KDS ages sane (no value above 24h unless the order is that old).
- Subscription: owner with no plan behaves as Free (website builder opens, no error page); Free picks a non-default template: upgrade message with path to plans, selection not applied; Paid can pick, downgrade re-locks (plan changes by super admin UI).
- Public: open QR URL `/Restrohub/<restaurantName>/<branchId>?tableNumber=N` menu loads; counter `tableNumber=0` disables waiter call; invalid table, unknown branch, unpublished site show a friendly page; search/filter/cart; place order with name+mobile only; double-tap submit gives one order; offline during submit shows error then succeeds on retry; item made unavailable between add and submit; service request sent once; UPI link renders and invalid VPA shows an error (stub).

- [ ] **Step 1:** Write each folder's specs; **Step 2:** run, expect FAIL; **Step 3:** implement page objects; **Step 4:** run, expect PASS (expected-fails shown as such); **Step 5:** commit per folder.

### Task 8: Edge-case packs per flow (M4, flows 6.2, 6.4, 6.8 and section 5 conventions)

**Files:** `tests/profile/`, `tests/branches-tables/`, `tests/website-preview/`, `tests/conventions/`.

- Profile: edit name/phone validation, persist after refresh, cancel discards; change password wrong-current / mismatch / weak / same-as-old / success then old password fails (**use the bootstrap user, never the super admin**); focus is kept while typing; Overview numbers match dashboard for the selected branch and change with the branch.
- Branches/tables: branch create/edit/deactivate with duplicate/long/special names; header branch selector switches dashboard/orders/menu/tables, persists across refresh, long name truncates (bounding-box check against the arrow); tables add/edit/delete/duplicate/zero/negative/decimal capacity/bulk/QR displays and downloads (`page.waitForEvent('download')`)/delete with open order; Free-plan caps show upgrade message.
- Website/preview: publish/unpublish, unsaved-changes prompt; slug for names with spaces, apostrophes, unicode, symbols-only (valid slug, unknown slug shows fallback); section nav scrolls; logo click stays in preview; preview cart add/increase/decrease-to-zero/persist on refresh/empty; device toggles resize iframe.
- `conventions/`: a parameterised helper `runConventions(page, formSpec)` applying section 5 (double-click, whitespace-only, `nasty` strings, back/forward, refresh mid-flow, second tab, offline/slow with route abort) to each create form (branch, table, menu, category, food, custom order, registration).

- [ ] **Steps 1-5** as in Task 7 (write failing specs, implement, pass, commit per folder). Every edge case in TESTING-PRD 6.x not automated must be listed in `coverage/flows.json` with `status: "gap"` and a reason.

### Task 9: Responsive, dark mode, accessibility, cross-browser (M5, flows 6.11-6.14)

**Files:** `tests/responsive/`, `tests/theme/`, `tests/a11y/`, `tests/robustness/`, `playwright.config.ts` (extra projects).

- Responsive `@p1`: for viewports 320, 360, 390, 768, 1024, 1280, 1920 (portrait+landscape for the first four) over the key page list, assert `document.documentElement.scrollWidth <= innerWidth`, no clipped text in header/branch select, touch targets `boundingBox >= 44px` on interactive controls (with `hasTouch`), tabs and chip rows scrollable by swipe, mobile menu opens/closes, sticky header not covering the focused element; 200% text zoom (`page.addStyleTag` root `font-size:200%`) does not overflow.
- Theme `@p1`: toggle on login, landing, admin, customer site; persists after refresh and login; first visit follows `colorScheme` emulation; screenshots `toHaveScreenshot` for key screens in both themes. **Baselines stored in CI artifact storage by default (open question 5); locally written to git-ignored `__screenshots__`**, switch is one config flag.
- A11y `@p1`: `AxeBuilder` (tags `wcag2a,wcag2aa,wcag21a,wcag21aa`) on every major page in both themes, fail on `serious|critical`; keyboard-only run of login, menu create, custom order (tab order, visible focus, Esc closes modal, focus trapped and returned); labels present, errors announced (`role=alert`/`aria-live`).
- Robustness `@p2`: projects for firefox, webkit, Pixel 7 (mobile Chrome), iPhone 14 (mobile Safari) running the `@smoke` set; localStorage blocked via `addInitScript` shows a graceful message; slow 3G via CDP (chromium only); tab suspend/resume via `page.evaluate(() => dispatchEvent(new Event('visibilitychange')))`.

- [ ] **Steps 1-5** as above; run only after Task 8 is green. Expected: PASS or tagged expected-fail with finding reference.

### Task 10: Reporting polish, CI, acceptance verification (M7)

**Files:** Modify `src/support/reporter.ts`; create `.github/workflows/track-a-ui.yml`, `RestroHub-Testing/playwright/README.md`; fill `coverage/flows.json`.

- [ ] **Step 1: Write failing check:** a script `npm run verify:acceptance` asserting (a) every flow id 6.1-6.14 in `coverage/flows.json` has at least one test id or an explicit gap with reason; (b) `reports/<runid>/` contains `index.html`, `results.xml`, `results.json`, `findings.json`, `coverage.md`; (c) secrets scan finds nothing; (d) process exit code is non-zero when a seeded `@p0` failing fixture runs (use a throwaway spec under `tests/_selfcheck/`, excluded from normal suites).
- [ ] **Step 2:** Run it. Expected: FAIL.
- [ ] **Step 3:** Implement the missing pieces. CI: Node 18, `npx playwright install --with-deps`, `retries: 1`, secrets from repository secrets, upload `reports/` and traces as artifacts, nightly `full` schedule, manual dispatch with `suite` input; pass-on-retry written to `findings.json` as `flaky: true`. README documents inputs, live mode, sweep, tags.
- [ ] **Step 4:** Run `RH_SUITE=smoke npm test` twice against local dev; time it. Expected: both pass, each < 10 minutes, second run needs no cleanup, `verify:acceptance` PASS.
- [ ] **Step 5:** Commit `feat(testing): reporting, CI and acceptance check`.

## Self-review against TESTING-PRD

- Spec coverage: sections 3 (Task 1, 3), 4 (Task 4), 5 (Task 5, 8), 6.1-6.14 (Tasks 6-9), 7 (Task 4), 8 (Task 2, 10), 9 (Global Constraints, tags), 12 (Task 10 verification). Section 13 intentionally excluded.
- Open questions that block nothing: stubs assumed yes (Task 5), baselines in CI storage (Task 9), staging out of scope until a URL and a test super admin are supplied.
- Risks flagged: UI-only bootstrap is slow, so state is saved per role and the tenant is created once per run (Task 4); real-time and payments stubbed or observed only at the boundary (Tasks 5, 7).

## Decisions needed before execution

1. Confirm the "live" interpretation (headed, watchable, optional pause and interactive credential prompt).
2. Confirm the `AdminRoute` finding stance: pin PRD behaviour (SUPER_ADMIN only) and let the test fail as `@expected-fail`, versus aligning the test to current code.
3. Local seed data: the suite stays independent of the dev seed users; confirm that is wanted.
