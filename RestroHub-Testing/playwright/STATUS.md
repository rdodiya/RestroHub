# Track A status

Plan: `docs/superpowers/plans/2026-12-11-track-a-playwright-ui-tests.md`

## Done
- Task 1: skeleton, env validation
- Task 2: redaction, findings reporter
- Task 3: startup checks, login page, live mode
- Task 4: tenant bootstrap, teardown, sweep (DB-assisted where the UI has no control)
- Task 5: shared fixtures and stubs (console guard, generic error check, nasty inputs, Google/Cloudinary/UPI stubs)
- Task 6a: flow 6.1 login and session (tests/login-session; 5 expected-fail findings, 1 fixme)
- Task 6b: flow 6.3 super admin area (tests/superadmin; 2 expected-fail findings, 1 fixme)

- Task 6c: flow 6.10 cross-tenant and role visibility (tests/role-visibility; 3 expected-fail findings, 2 fixme)
- Task 7a: flow 6.5 menu, categories and food (tests/menu; 6 expected-fail findings, 3 fixme)
- Task 7b: flow 6.6 orders, kitchen, dashboard (tests/orders)
- Task 7c: flow 6.7 subscription gates (tests/subscription; 2 expected-fail findings)
- Task 7d: flow 6.9 public customer site and ordering (tests/public-ordering; 10 expected-fail checks (9 findings), 2 fixme)

- Task 8a: flow 6.2 profile and change password (tests/profile; 3 expected-fail findings)
- Task 8b: flow 6.4 branches, tables and header branch selector (tests/branches-tables; 7 expected-fail findings, 3 fixme)

- Task 7a-7d: menu (6.5), orders/kitchen/dashboard (6.6), subscription gates (6.7), public ordering (6.9)

- Task 8c: flow 6.8 website preview (tests/website-preview; 8 pass, 1 expected-fail, 11 fixme). PARTLY VERIFIED: the last edit (two tests turned into fixme) was not re-run, and two green runs in a row were not achieved

- Task 8 verified 2026-12-18: tests/profile, tests/branches-tables, tests/website-preview green (68 passed, 17 skipped/fixme) after fixing the profile Overview branch-count check (test bug: it counted soft-deleted cards)
- Task 8d: section 5 conventions on the branch and table create forms (tests/conventions; 12 pass: double-click, refresh mid-form, aborted request then retry, back/forward, whitespace-only, nasty text)

- Task 9: flows 6.11-6.14 (tests/responsive, theme, a11y, robustness). Chromium only run; 31 a11y checks pass with the known violations as expected failures. Phone projects (`pixel7`, `iphone14`) exist behind `RH_MOBILE=1`, and Firefox/WebKit via `RH_BROWSERS`; they were NOT run
  - F6.11-1 low: inline links ("Sign Up" on /login, "View All" on the dashboard) and the "Remember me" checkbox are under 44px on a phone (expected-fail)
  - F6.13-1 critical: icon buttons with no accessible name (register password eye, header profile, menu card, branch card, profile avatar)
  - F6.13-2 critical: header branch select has no accessible name on every admin page; website builder has 9 unnamed selects and 19 unlabelled colour inputs
  - F6.13-3 serious: low contrast (admin sidebar captions in both themes; dark login button; dark register/forgot captions)
  - F6.13-4 serious: landing cards are buttons containing interactive content; preview iframe aria-prohibited-attr
  - F6.13-5 medium: form validation messages are not announced (no role=alert / aria-live)
  - F6.14-1 medium: blocked localStorage gives a blank page (ThemeContext reads it with no try/catch)
  - Slow 3G is test.fixme: the Vite dev server serves too many modules; needs a production build
  - Theme screenshot baselines are written on first run to a git-ignored `*-snapshots/` folder (first run in a new checkout writes them and passes the second time)

- Task 10: reporting, CI, acceptance (2026-12-18). `npm run verify:acceptance` checks flows 6.1-6.14, the report files of the newest run (and that it is under 6 h old), a secrets scan, and that a seeded failing @p0 test exits non-zero. `.github/workflows/track-a-ui.yml` (manual dispatch + nightly full; Node 20, not 18, because the pinned Playwright/TypeScript need it) and `README.md` are added. The workflow has NOT been run on GitHub.
  - Verified locally: `RH_SUITE=smoke npm test -- --project=chromium` twice in a row, 39/39 each, 4.5 and 4.6 min; `npm run sweep` afterwards found 0 leftovers; verify:acceptance OK. Not verified: Firefox/WebKit/phone projects, the CI workflow, a run against any host but localhost.
  - Fixes made while getting there: default workers 4 (14 workers queued behind the auth rate limit and timed out; `RH_WORKERS` overrides), default test timeout 60 s, tenant A tag `0a` and tenant B tag `tenantb` (see F6.6-10), isolation smoke no longer asserts "exactly one branch", public order name `cust-pub-happy` (collided with the admin order test)
  - F6.6-10 medium: with 2+ branches, "Create New Order" places the order on the restaurant's first branch by id (`fetchRestaurantId` -> `getBranches().get(0)`) while the Orders list with "All Branches" shows `branches[0]` of the name-sorted branch list, so an order can vanish from the list of the same page. The suite works around it: tenant A's main branch name sorts first
  - Pass `--reporter=line` and the config reporters (html, junit, json, findings) are skipped; use `npm test` as is for a run you want to check with verify:acceptance

- First FULL run (`RH_SUITE=full`, chromium, 4 workers) 2026-12-18: 298 passed, 21 failed, 28 skipped, 56 did not run, 28.8 min. NOT green. Smoke is green; the full suite is not yet.
  - Cause of the failures (read from the errors, not guessed): the suite's own data hits two product caps. (1) The category list shows page 0 only, 10 rows by name, shared by all restaurants (F6.5-2): the menu specs left ~8 `cat-*`/`food-*` categories that sort before `pub-cat2` and `sub-cat`, so `ensureSite` ("public site was not ready in 6 minutes") and the subscription/live-orders catalog checks never saw their category. (2) The branch selector and branch list show 10 (F6.4-6): the menu specs left one active branch per test (46 active at the end), so `selectOption` for the selector, dashboard and profile specs found no option.
  - Fixes made afterwards: `deleteCategoriesByLabel` (src/support/db.ts) called in `afterAll` of tests/menu/categories.spec.ts and foods.spec.ts; `afterEach` branch cleanup in tests/menu/menus.spec.ts. VERIFIED only for the categories part: `tests/menu` alone, 41 passed, teardown found 0 foods and 3 categories left. The menus.spec branch cleanup was NOT run.
  - A second full run to confirm was started and then killed when the machine ran low on memory (it also stopped the backend and Vite). No result. Dev servers were not restarted.
  - The killed runs left rows in the local DB; they were removed directly with `deleteAutotestRows()` (0 autotest rows afterwards). `npm run sweep` did clean up a killed run correctly earlier (53 branches, 29 orders).

## Resume here (2026-12-18)
Tracks plan tasks 1-10 are all done. Open items, none blocking:
1. Run the Firefox/WebKit projects (`RH_BROWSERS=chromium,firefox,webkit`) and the phone projects (`RH_MOBILE=1`) on the @smoke set; fix what shows up.
2. Run the workflow on GitHub once secrets `RH_SA_EMAIL`, `RH_SA_PASSWORD` and variable `RH_WEB_URL` exist.
3. FIRST: re-run `RH_SUITE=full` (about 30 min; start backend and Vite as described below, run it detached because tool calls cap at 10 min) and check that the 21 failures above are gone after the data-hygiene fixes. Then run it twice in a row. If branch-heavy specs still push past 10 active branches, give the branch-creating specs (branches-tables, conventions, profile) their own cleanup or a separate tenant.
4. Slow 3G (6.14) needs a production build; remaining gaps are listed per flow in `coverage/flows.json`.
5. Product findings are listed below; none are fixed here.
Commit and push after every task (`git push origin feature/track-a-playwright-ui`).

## How to run Track A locally (SQL Server dev profile)
Work in the worktree `D:\projects\Restroly\.worktrees\track-a-ui` (branch `feature/track-a-playwright-ui`).
Needs SQL Server on localhost:1433 (db `testDb`, `sqlcmd` on PATH) and JDK 21.
1. Backend (from `RestroHub/`, Windows cmd): `set "JAVA_HOME=<path to JDK 21>"`, `set "JWT_SECRET=<random string, 32+ chars>"` (required, no default; the backend does not start without it), and `set SPRING_MAIL_HOST=smtp.example.com` (stops real mail during runs), then `.\gradlew.bat bootRun`. Wait for "Started RestaurantApplication". Health: `http://localhost:8181/restroly/actuator/health`.
2. Frontend (from `RestroHub-FrontEnd/`): `npm install` once, then `set "VITE_API_BASE_URL=http://localhost:8181/restroly"` and `npx vite --port 3000 --strictPort`. Keep the quotes: a trailing space in the value turns the API URL into `/restroly%20/...` and every login fails with "Invalid username or password". Port 3000 must be free.
3. Suite (from `RestroHub-Testing/playwright/`): `npm install` once and `npx playwright install chromium`. Copy `.env.example` to `.env` (git-ignored) and set `RH_SA_EMAIL`, `RH_SA_PASSWORD` (the dev seed super admin from `scripts/db/01_seed_users*.sql`), `RH_WEB_URL=http://localhost:3000`, and `DB_PASSWORD` for the DB-assisted steps. Never commit `.env`.
4. Run: `npx playwright test tests/smoke --project=chromium` (about 1.5 min, includes the ~70 s tenant bootstrap), or `RH_SUITE=full npx playwright test tests/<folder> --project=chromium`. Reports go to `reports/<runid>/`. Headed and watchable: `RH_LIVE=1`.
5. Leftovers after a crashed run: `npm run sweep`.
6. Login/register/forgot-password allow 10 POSTs a minute per IP; the suite queues behind `src/support/authGate.ts`, so do not run several suites in parallel.
Last known result: `tests/smoke` 4/4 passed (2026-12-17), teardown clean.

## DB-assisted in 6.6
- Orders specs insert a published site + menu-category link (no UI for either) and back-dated orders (KDS age) via src/support/db.ts; teardown removes orders, tables, sites and themes of autotest rows

## Skipped (needs keys, code only, not run against the real service)
- Email verification link (replaced by a DB update in `src/support/db.ts`)
- WhatsApp, email sending, Google sign-in, Cloudinary, UPI apps

## Known gaps and findings
- No create-restaurant screen; restaurants come from approving a sign-up.
- Super admin cannot create a branch for a tenant; the owner does it.
- Users/restaurants have no delete control; cleanup hard-deletes them in the DB.
- Audit history rows from test runs are left behind.
- Branch card menu button has no accessible name (a11y finding).
- Bootstrap takes about 70 seconds per run.
- Backend sends real mail during runs; start it with `SPRING_MAIL_HOST=smtp.example.com` to skip.
- Login/register/forgot-password are rate-limited to 10 POSTs per minute per IP; tests queue behind `src/support/authGate.ts`.
- 6.1 findings: F6.1-1 no return-to after login; F6.1-2 session loss redirects with no message; F6.1-3 forgot-password reveals unknown emails; F6.1-4 padded email not trimmed; F6.1-5 tokenless API calls get 403 not 401, so no auto-redirect.
- 6.3 findings: F6.3-1 last Admin of a restaurant can be revoked; F6.3-2 no max plan duration, overflow shows a generic 409 message.
- Subscription screen has no end-date control (months only); owners have no screen showing their plan.

- 6.10 findings: F6.10-1 foods/categories shared across restaurants; F6.10-2 MANAGER sees Add Branch (server answers 403); header search box is not wired to anything

## Product findings (tests tagged expected-fail, not fixed)
- F6.2-1 low: change password accepts a password with no uppercase/number/special character (card text says they are required; form and server only check length 8)
- F6.2-2 low: a new password equal to the current one is accepted
- F6.2-3 medium on SQL Server: non-Latin characters in the profile name are stored as "?" (same cause as F6.5-4)
- F6.4-1 low: two branches with the same name can be created (the selector then shows the same label twice)
- F6.4-2 medium on SQL Server: branch names with emoji or non-Latin text are stored as "?"
- F6.4-3 low: table number 0 can be created although 0 is the Counter QR
- F6.4-4 low: the "Download QRs" button only shows "not available yet" (single-table PNG download works)
- F6.4-5 low: a long unbroken branch name overflows its card (heading grows to ~2300px) instead of truncating
- F6.4-6 medium: the header branch selector lists only the first 10 branches (no page size requested), so branch 11+ cannot be selected
- F6.5-1 low: adding a category with a name that already exists creates a second identical category
- F6.5-2 medium: the category sidebar and the food form's category list load only page 0 (10 categories, by name) with no paging; with 11+ categories the rest are unreachable
- F6.5-3 high on SQL Server: deleting a food item answers 500 (@SQLDelete "SET is_delete = true"; SQL Server has no `true` literal); the item stays. PostgreSQL is fine
- F6.5-4 medium on SQL Server: emoji and Arabic text in menu/category/food names are stored as "?" (varchar columns)
- KNOWN_ISSUES: re-create a menu on a branch after deleting it returns 409 (one menu per branch, soft delete keeps the key)
- Menu one-per-branch: tests create a fresh branch per menu
- Menu/food/category form labels are not tied to their inputs (a11y); the menu card's delete button has no accessible name
- F6.10-1 high (security): a brand-new restaurant's Menus page lists foods and categories of other restaurants (no tenant owner on Category/Food)
- F6.10-2 low: MANAGER sees "Add Branch" on /admin/store/branches although branches are owner-only (PRD 2.3); submit is refused with 403 and the page only logs "Save failed" 
- F6.1-1 medium: no return-to-original-page after login
- F6.1-2 low: session loss redirects to /login with no message
- F6.1-3 high (security): forgot-password for unknown email reveals "No account found" (account enumeration)
- F6.1-4 low: email with leading/trailing spaces is rejected (not trimmed)
- F6.1-5 medium: missing token gives 403 not 401, so api.js never redirects
- Auth endpoints allow 10 POSTs/min per IP; use `authGate()` before calling them outside page objects
- Admin header profile button has no accessible name (a11y)
- F6.3-1 medium: role revoke has no last-admin guard (restaurant can be left without an owner)
- F6.3-2 low: plan duration has no upper bound; a huge value returns a generic 409 "Data integrity violation"
- Role management form labels are not linked to their selects, and the Subscriptions assignment form has no labels at all (a11y)

## Gaps (Track B)
- Branch deactivate/restore: the menu entry and power button are commented out in BranchCard; only soft delete exists (test.fixme in tests/branches-tables/branches.spec.ts)
- Bulk table add: the tables page adds one table per submit (test.fixme in tests/branches-tables/tables.spec.ts)
- Free-plan caps on branches and tables: no limit exists in the code, so there is no upgrade message to test (test.fixme, both files)
- Public page search: the diner page has category tabs only, no search box (test.fixme in tests/public-ordering/menu.spec.ts)
- Diner order status tracking: the page shows a confirmation only, no status screen (test.fixme in tests/public-ordering/order.spec.ts)
- Reservations: no server endpoint exists (see F6.9-8); only the form checks are driven
- Category rename, reorder and delete (with foods inside): the UI has no such controls (fixme in tests/menu/categories.spec.ts)
- Food image upload to Cloudinary: the backend uploads, so only the form side (type/size checks, preview, cancel, failed save) is driven; the real upload is Track B
- Owner's plan reflected after a super admin plan change: no owner screen (test.fixme in tests/superadmin/subscriptions.spec.ts)
- Role assignment for a non-existent user id: the form only offers existing users (test.fixme in tests/superadmin/roles.spec.ts)
- Admin API refuses ADMIN/MANAGER/STAFF with 403 (UI side is covered: redirect and no data served)
- Owner sees no other tenant's users: no user list screen for owners (fixme in tests/role-visibility/tenant-isolation.spec.ts)
- Server refuses order quantity 0, negative or absurd: the form has no quantity field (test.fixme in tests/orders/admin-order.spec.ts)
- STAFF money masking is server side (covered in the UI as: no real prices shown, but see F6.6-3)
- F6.7-1 low: a locked template (Free/no plan) is a disabled button with an "Upgrade" badge; no message and no path to plans, and owners have no plans screen
- F6.7-2 medium: the gate checks subscription status = ACTIVE only; nothing sets EXPIRED and end_date is ignored, so an ended plan keeps premium templates
- 6.7 notes: no plan = Free works (builder opens in ~2 s; the earlier "hang over 2 minutes" was not reproduced); a refused save (403 UPGRADE_REQUIRED) shows the server text, stays on the page; a premium template saved while Paid stays applied after a downgrade (only locked in the picker)
- 6.7 DB-assisted: publishTestSite (site for the builder) and expireSubscription (UI takes months only, cannot create an expired plan)

- 6.9 findings: F6.9-1 high: printed table/counter QR encodes /Restrohub/<numeric restaurant id>/..., the site is looked up by slug, so the page shows built-in demo data; F6.9-2 medium: price changed after add is charged silently (no notice); F6.9-3 high: item set unavailable after add can still be ordered (createOrder does not check availability); F6.9-5 high: Counter QR (tableNumber=0, no tableId) cannot place an order; F6.9-6 high: "Pay via UPI Now" links to the bare VPA (not a upi://pay URL, no amount); F6.9-7 low: waiter/bill requests are not limited (every tap alerts staff); F6.9-8 high: reservations "confirmed" with an invented number, server has no endpoint; F6.9-9 medium: cart drawer X is covered by the site navigation, and "Added" toasts cover the quantity buttons for ~3 s; F6.9-10 low: ServiceFAB logs a React style warning when it closes
- F6.9-1 variant: unknown or unpublished site shows the demo restaurant (menu, Add buttons) instead of a not-found page
- 6.9 DB-assisted: publishTestSite + linkMenuCategory (no UI links a category to a menu, no site for a new restaurant); cleanup also removes service requests and UPI links of autotest branches
- 6.9 skipped (needs keys): real UPI apps (stops at the link, stubs.upi), WhatsApp receipt and mail
- 6.9 note: ServiceFAB asks /restaurants/1 for the "enabled" flag, whatever the restaurant (hard-coded id 1); not asserted

## Product findings, task 7 (expected-fail tests, not fixed)
- High: QR codes encode the numeric restaurant id, but the site is looked up by slug, so the QR shows demo data; unknown/unpublished sites show a fake menu (F6.9-1)
- High: unavailable items still accepted at checkout (F6.9-3); counter QR cannot place an order (F6.9-5); UPI pay link is a bare VPA with no amount (F6.9-6); reservations form shows a fake confirmation (F6.9-8)
- High on SQL Server: deleting a food returns 500 (F6.5-3); emoji/Arabic text stored as "?" (F6.5-4)
- Medium: price change after add-to-cart charges the new price with no notice (F6.9-2); category lists capped at 10 (F6.5-2); no order status transition rules (F6.6-1); Average Order Value card never renders (F6.6-7); dashboard feed uses the default branch (F6.6-5); plan end date ignored by the template gate (F6.7-2)
- Low: duplicate category names, cancelled orders hidden, staff see Rs 0, mixed money formats, raw-minute KDS ages, locked templates give no explanation, no waiter-call feedback
- Intermittent: React duplicate-key warning on /admin/orders (F6.6-9)

## Verification state of tasks 8a/8b
- Verified 2026-12-18 in ONE combined run with 8c (68 passed, 17 fixme/skipped) plus a re-run of tests/profile after a test fix; the full folders were not run twice back to back (see Resume here, item 3). Their @smoke tests are inside the two green smoke runs.
- Findings so far: F6.2-1..3, F6.4-1..6 (header branch selector lists only the first 10 branches is the most important).

## Flow 6.8 website preview (tests/website-preview)
- The preview is an iframe of /Restrohub/<slug>/<branchId>?preview=1; the public page ignores ?preview=1, so the preview cart is the normal diner cart. Specs reuse the tenant A site published by tests/public-ordering (ensureSite); the iframe is driven through a Frame cast to Page (WebsitePage.frame()).
- Slug cases (spaces, apostrophe, padded, symbols, accents, emoji) stub GET /secure/api/v1/users/fetchRestaurantId and check the address bar and iframe src; the rule is trim, lowercase, runs of non a-z0-9 to "-", strip edge hyphens ("Kashi's Cafe" gives kashi-s-cafe, the code comment says kashis-cafe).
- F6.8-1 low: the diner cart is React state only; reloading the preview (or the page) empties it (test.fail)
- F6.8-2 low (unverified, from reading SiteContext.fetchSlug; test is fixme): a restaurant name with no a-z/0-9 (symbols only, or only non-Latin letters) gives an empty slug; the id fallback runs only when there is no name, so the preview shows "Save your website details to see a preview" (not run). Accented names lose their letters (Café Münch gives caf-m-nch), which can collide.
- Gaps (test.fixme): publish/unpublish has no UI (is_published is DB-only); no unsaved-changes prompt in the builder.
- A slug with no published site renders the built-in demo restaurant in the preview (F6.9-1); the admin console logs the failed lookup (allowed in these specs).
- UNVERIFIED: tests/website-preview/slug.spec.ts is test.fixme. With fetchRestaurantId stubbed to a name that has no published site, the admin builder stayed blank for 30 s in the first run (cause not investigated: possibly the 404 site lookup, possibly the stub). Next step: stub the /sites/<slug>/config call too, or sign up a real restaurant with an awkward name, then drop .fixme and confirm F6.8-2.
- UNVERIFIED too: preview.spec.ts section-link scroll and logo-click tests are test.fixme; both hit the 90 s test timeout in the first full run (machine was slow, 8 min run; the Contact nav link click inside the iframe is the suspect, .first() may pick a hidden link). Written against Navigation.jsx (nav links are #hero/#about/#menu/#gallery/#reservations/#contact; logo click scrolls to top and preventDefault).
- Run record: first full run 10 passed, others timed out as above; a second consecutive green run was NOT completed (time limit).

## Verification against fix/state-machine-guards (2026-12-27)
Read from source on branch `fix/state-machine-guards` (HEAD 2ca72b0). The status text and commit messages were not trusted and nothing was run, so UI-only symptoms are marked "needs a run". Paths are relative to the repo root; the backend root is `RestroHub/src/main/java/com/restroly/qrmenu`.

| Id | Finding | Verdict | Evidence |
|---|---|---|---|
| F6.1-1 | No return-to after login | Still open | `RestroHub-FrontEnd/src/pages/public/Login.jsx:244-245,285-286` always `navigate(postLoginPath(roles))` |
| F6.1-2 | Session loss redirects with no message | Still open | `services/common/api.js:47-48` clears the session and sets `window.location.href = '/login'` |
| F6.1-3 | Forgot-password reveals unknown email | Still open | `auth/service/AuthServiceImpl.java:175-179` |
| F6.1-4 | Padded email not trimmed on login | Still open | `AuthServiceImpl.java:49-56` passes the username as typed; `Login.jsx:31` has no trim |
| F6.1-5 | No token gives 403 not 401 | Still open | `config/SecurityConfig.java` configures no `exceptionHandling`/entry point |
| F6.2-1 | Change password only checks length | Still open | `user/dto/ChangePasswordRequestDTO.java:19-20` (`@Size(min = 8)` only) |
| F6.2-2 | New password equal to current accepted | Still open | `user/service/UserServiceImpl.java:575-581` |
| F6.2-3 | Non-Latin profile name stored as "?" (SQL Server) | Still open | no `@Nationalized`/`nvarchar` anywhere under `src/main`; dev datasource is SQL Server |
| F6.3-1 | Last Admin can be revoked | Still open | `user/service/RoleAssignmentService.java:89-105` has no last-admin check |
| F6.3-2 | No max plan duration | Still open | `subscription/dto/RestaurantSubscriptionRequest.java:15` (no `@Max`), `SubscriptionServiceImpl.java:176-178` |
| F6.4-1 | Duplicate branch names accepted | Contradicted by source, needs a run | `branch/service/BranchServiceImpl.java:52-61` rejects an exact duplicate with 409 and the form shows `response.data.message` (`BranchFormModal.jsx:108-112`). The spec only asserts the message text; case or padding variants depend on DB collation |
| F6.4-2 | Emoji/non-Latin branch name stored as "?" (SQL Server) | Still open | same as F6.2-3 |
| F6.4-3 | Table number 0 can be created | Contradicted by source, needs a run | `table/dto/TableRequestDTO.java:19-21` `@Min(1)` with `@Valid` at `table/controller/TableController.java:86`; the form only checks "not empty" (`TableFormModal.jsx:39`). Side effect: a counter table 0 cannot exist, see F6.9-5 |
| F6.4-4 | "Download QRs" only says not available | Still open | `components/admin/store/tables/TablesHeader.jsx:12-13` |
| F6.4-5 | Long branch name overflows card | Needs a run | `components/admin/store/branch/BranchCard.jsx:138-139` now has `min-w-0` and `truncate` |
| F6.4-6 | Branch selector lists only 10 | Still open | `context/BranchContext.jsx:26-28` sends no size; default is 10 (`common/util/ApiConstants.java:17`). The branches page asks for 50 (`BranchesGrid.jsx:32-38`) |
| F6.5-1 | Duplicate category names allowed | Still open | `category/service/CategoryServiceImpl.java:34-51` has no duplicate check |
| F6.5-2 | Category lists show page 0 / 10 rows only | Still open | `components/admin/menu/menuCard/CategorySidebar.jsx:50` (`size=10`, no paging), `category/controller/CategoryController.java:47`. Lists are now per restaurant (F6.10-1), so tenants no longer crowd each other out |
| F6.5-3 | Food delete 500 on SQL Server | Still open (PostgreSQL fine) | `food/entity/Food.java:29` `SET is_delete = true` |
| F6.5-4 | Emoji/Arabic stored as "?" (SQL Server) | Still open | same as F6.2-3 |
| F6.6-1 | No order status transition rules | Fixed | `common/enums/OrderStatus.java:30` `canTransitionTo`; enforced in `order/service/impl/OrderServiceImpl.java:178,193,290-298` (409 `INVALID_ORDER_STATUS_TRANSITION`) |
| F6.6-3 | STAFF sees Rs 0 | Still open (display only) | server masks money (`order/dto/OrderResponse.java:139-150`) but `OrderCard.jsx:38-46,370` renders the missing value as "Rs 0" |
| F6.6-5 | Dashboard live feed uses the default branch | Still open | `components/admin/dashboard/cards/LiveOrders.jsx:78-89` uses `fetchRestaurantId` branch, not the selected one |
| F6.6-7 | Average Order Value card never renders | Still open | backend field is `avgOrderValue` (`admin/dashboard/dto/DashboardInsights.java:19`), card reads `averageOrderValue` (`StatsSection.jsx:129`) |
| F6.6-9 | React duplicate-key warning on /admin/orders | Needs a run | list keys are `order.orderId` (`OrdersGrid.jsx:186`); the intermittent cause is not visible in source |
| F6.6-10 | Create Order uses first branch by id | Still open | `components/admin/orders/Orders.jsx:83-97` takes the branch from `fetchRestaurantId` (`user/controller/UserController.java:272` `getBranches().get(0)`) |
| F6.7-1 | Locked template gives no explanation | Partially fixed | `TemplateSelector.jsx:84-86` toasts "Upgrade to Pro"; `ThemeSelector.jsx:282-298` is still a disabled button; no plans screen for owners. Which picker the UI uses needs a run |
| F6.7-2 | Plan end date ignored by template gate | Partially fixed | `SubscriptionServiceImpl.java:241-246` (`isInEffect`) is used by the gate (`template/service/SiteConfigServiceImpl.java:100`), but auto-renew rows never lapse (the form and server both default auto-renew to true, `:187`) and nothing sets EXPIRED |
| F6.8-1 | Diner cart lost on reload | Still open | cart is React state; only table info goes to sessionStorage (`context/CustomerOrderContext.jsx:27-57`) |
| F6.8-2 | Name with no a-z/0-9 gives empty slug | Still open | `context/SiteContext.jsx:488-496` (id fallback only when no name) |
| F6.9-1 | Table/counter QR encodes numeric restaurant id; unknown site shows demo | Still open | `components/admin/store/tables/Tables.jsx:27-30` and `TableQRModal.jsx:12-15` use the id; `SiteContext.jsx:392-397` falls back to `defaultSiteData` |
| F6.9-2 | Price change after add charged silently | Still open | server uses current price; no notice in `CustomerOrderContext.jsx` |
| F6.9-3 | Unavailable item can be ordered | Fixed | `order/service/impl/OrderServiceImpl.java:99-101` ("sold out", 400) |
| F6.9-5 | Counter QR cannot place an order | Still open | `OrderServiceImpl.java:78-84` needs an existing active `tableId`; `TableQRModal.jsx:16-17` sends only `tableNumber=0`, and a table 0 cannot be created (F6.4-3) |
| F6.9-6 | "Pay via UPI" is a bare VPA | Fixed in source, needs a run | `order/controller/PublicOrderController.java:75-84` builds `upi://pay?...am=...` (`payment/service/PaymentServiceImpl.java:86-109`); no link without a branch UPI id; replay path `OrderServiceImpl.java:131-139` |
| F6.9-7 | Waiter/bill requests not limited | Still open | `notification/service/ServiceRequestService.java` creates a PENDING row per call (`:84`), no throttle or duplicate check |
| F6.9-8 | Reservations "confirmed" with no endpoint | Still open | `services/public/ApiService.js:99-110` simulates success; no reservation controller in the backend |
| F6.9-9 | Cart drawer X covered, toasts cover buttons | Needs a run | layout/z-index only |
| F6.9-10 | ServiceFAB React style warning | Needs a run | inline `styles.*` objects in `ServiceFAB.jsx`; warning source not visible. The hard-coded restaurant id 1 fallback is gone (`ServiceFAB.jsx:35-42`) |
| F6.10-1 | Foods/categories shared across restaurants | Fixed | `t_category_master.rest_id` (V2 migration); `security/AccessGuard.java` `category`/`food`/`restaurantScope`; scoped lists `CategoryServiceImpl.java:75-78,154-157`, `FoodServiceImpl.java:126-139`; id routes `CategoryController.java:38-71`, `FoodController.java:74-316`. Existing databases need the backfill in ReadMe.md; categories used by no menu stay unowned (super admin only) |
| F6.10-2 | MANAGER sees Add Branch; header search not wired | Still open | `components/admin/store/branch/BranchHeader.jsx:37` has no role check; `components/admin/Header.jsx:161-167` search input has no handler |
| F6.11-1 | Inline links and checkbox under 44px | Still open | `Login.jsx:474` (`h-4 w-4` checkbox), `:524-528` (Sign Up link), `LiveOrders.jsx:137-141` (View All) |
| F6.13-1 | Icon buttons with no accessible name | Still open | no `aria-label` in `Register.jsx` (only dark mode, `:279`) or `BranchCard.jsx`; the login eye is named (`Login.jsx:453`). Header profile button has visible text, so needs a run |
| F6.13-2 | Branch select and builder controls unnamed | Still open | `Header.jsx:181-189` `<select>` has no label or `aria-label` |
| F6.13-3 | Low contrast | Needs a run | computed colours; no related change on this branch |
| F6.13-4 | Cards are buttons with interactive content; iframe aria-prohibited-attr | Needs a run | no related change on this branch |
| F6.13-5 | Validation messages not announced | Still open | `role="alert"`/`aria-live` exist only in `components/common/ErrorBoundary.jsx` |
| F6.14-1 | Blocked localStorage gives a blank page | Still open | `context/ThemeContext.jsx:9,19` no try/catch |
| KNOWN_ISSUES | Re-creating a menu on a branch returned 409 | Fixed in source, needs a run on old DBs | `menu/service/MenuServiceImpl.java:57,187,259` check only non-deleted menus, entity has no unique key; databases made earlier need `scripts/db/05_drop_menu_branch_unique.sql` |

Not checked individually (low, mixed display findings): mixed money formats, raw-minute KDS ages, waiter-call feedback. "Cancelled orders hidden": the Orders page now has a Cancelled filter (`Orders.jsx:151`), whether "All" hides them was not checked.
Totals (49 rows): Fixed 3 (F6.6-1, F6.9-3, F6.10-1); fixed in source, not confirmed by a run 2 (F6.9-6, menu re-create); partially fixed 2 (F6.7-1, F6.7-2); needs a run 8 (F6.4-1, F6.4-3, F6.4-5, F6.6-9, F6.9-9, F6.9-10, F6.13-3, F6.13-4); still open 34.
