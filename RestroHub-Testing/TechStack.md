# RestroHub Automation Testing: Tech Stack

Companion to `TESTING-PRD.md`. Choices favour the least new tooling, since the frontend team already works in JavaScript/Node.

## Decision

Two tracks, two tools:

- **Track A (UI):** TypeScript + Playwright Test for browser testing.
- **Track B (API and load):** Apache JMeter for backend API functional, security-smoke and load tests, as a separate flow with its own project folder, run command and report.

Playwright does not call the REST API to assert behaviour, and JMeter never opens a browser.

Why
- One tool covers real-browser UI automation, network stubbing, tracing, screenshots, video, parallelism, retries and HTML/JUnit reporting.
- Same language as the React frontend, so contributors need no second ecosystem.
- Auto-waiting and role-based locators suit the app's accessible markup.
- Alternatives considered: Cypress (weaker multi-origin and parallel story), Selenium/Java or pytest-playwright (extra language for contributors, no gain here).

## Track B: JMeter components

| Concern | Choice | Notes |
|---|---|---|
| Tool | Apache JMeter 5.6.x | Needs Java 17+; the project already requires Java 21 |
| Runner | Non-GUI CLI (`jmeter -n -t ... -l ...`), optionally the JMeter Maven plugin | GUI only for authoring |
| Test plans | `.jmx`, one Test Fragment per feature, master plan includes them | Reused by functional and load runs |
| Data | CSV Data Set Config (roles, endpoints, expected status) | Role/endpoint matrix, boundary values |
| Auth | HTTP Header Manager + JSON Extractor for token | Token per thread |
| Assertions | Response/JSON Assertions, JSON Path, JSON Schema (plugin) | Status, contract, no stack traces |
| Secrets | `${__env(RH_SA_EMAIL)}` / `${__env(RH_SA_PASSWORD)}` or `-J` from CI secrets | Never in `.jmx`/CSV; redact in JTL |
| WebSocket | JMeter WebSocket Samplers plugin | STOMP over `/ws` (P2) |
| Load shaping | Concurrency Thread Group, Throughput Shaping Timer (plugins) | `baseline`, `soak`, ramp profiles |
| Reports | JTL + HTML dashboard, JUnit-style XML | Plus a small redaction script |
| Server metrics | PerfMon plugin (optional) | CPU/memory during load |
| Plugin manager | JMeter Plugins Manager CLI | Pinned versions in `plugins.txt` |

Why JMeter for this track: GUI-authored plans that non-programmers can read, built-in data-driven runs, assertions and HTML dashboards, and the same plans scale from a functional pass to a load test.

## Components (Track A)

| Concern | Choice | Notes |
|---|---|---|
| Runtime | Node.js 20 LTS | Matches frontend tooling |
| Language | TypeScript (strict) | Typed page objects and fixtures |
| Runner | `@playwright/test` | Projects for chromium, firefox, webkit, mobile emulation |
| Network stubbing | Playwright `page.route` | Stub Cloudinary, Google OAuth, UPI hand-off; force offline/slow/error cases |
| Config and inputs | `dotenv` + `zod` env schema | Fails fast on missing or invalid inputs |
| Accessibility | `@axe-core/playwright` | WCAG 2.1 AA rules |
| Visual checks | Playwright `toHaveScreenshot` | Light and dark baselines at fixed viewports |
| Test data | Own factories (`@faker-js/faker`) | `autotest-<runid>` prefix |
| Live updates | Two browser contexts | Customer places order, admin page updates without refresh |
| Performance smoke | `k6` (optional, separate script) | Informational thresholds only |
| Reporting | Playwright HTML + JUnit + JSON | Plus custom redaction step |
| Lint / format | ESLint, Prettier | Same rules family as frontend |
| CI | GitHub Actions | Matrix by browser; nightly full run |

## Proposed layout (to be created later)

Two independent folders under the project root; neither imports the other.

```
RestroHub-Testing/
  TESTING-PRD.md
  TechStack.md
  api-jmeter/                 # Track B
    plans/                    # master.jmx + fragments/*.jmx (auth, authz, tenant, menu, order, ...)
    data/                     # roles.csv, endpoint-matrix.csv, boundary-values.csv
    plugins.txt               # pinned JMeter plugins
    scripts/run.sh|.bat       # non-GUI runner, env validation, allow-list check
    scripts/redact.*          # strip secrets from JTL/logs
    scripts/sweep.*           # delete leftover autotest-* data
    reports/                  # git-ignored
  package.json                # Track A starts here
  playwright.config.ts
  .env.example            # variable names only, no values
  src/
    config/env.ts         # input validation, host allow-list, health check
    fixtures/             # per-role login state, tenant bootstrap via UI, cleanup
    pages/                # page objects: Login, Dashboard, Orders, Menu, Website...
    data/factories.ts
    utils/redact.ts
  tests/
    auth/  superadmin/  restaurant/  menu/  orders/  subscription/
    website/  public/  roles/  profile/  responsive/  darkmode/  a11y/  robustness/
  scripts/sweep.ts        # delete leftover autotest-* data
  reports/                # git-ignored
```

## Conventions

- Role-based locators (`getByRole`, `getByLabel`); no CSS class selectors, no `waitForTimeout`.
- Page Object Model for every screen; tests assert observable behaviour only.
- Tags in titles: `@smoke`, `@regression`, `@a11y`, `@visual`, `@expected-fail`; `RH_SUITE` maps to `--grep`.
- Auth: log in once per role in global setup, store `storageState`, reuse per project.
- Tenant bootstrap and cleanup through the super admin UI; teardown deletes tagged data.
- Edge cases (offline, slow, 5xx, expired token) are produced by routing/aborting browser requests or clearing storage, not by calling the backend.
- Parallel by file; each test creates its own data.

## Secrets and safety

- Credentials only from environment or a git-ignored `.env` (both tracks); `.env.example` lists names only.
- Redaction layer strips `Authorization`, `password`, `token`, `refreshToken` from logs, traces and reports.
- Writes refused unless the host is on the allow-list or `RH_ALLOW_WRITES=true`.
- Never commit `reports/`, `.env`, `storageState` files, traces, or JTL result files.
- Load profiles refuse to run unless the host is allow-listed and `RH_LOAD` is set explicitly.

## Commands (planned)

Track B (API / load):

```bash
cd api-jmeter
cp .env.example .env                     # RH_API_URL, RH_SA_EMAIL, RH_SA_PASSWORD (git-ignored)
scripts/run.sh functional                # non-GUI functional + role/tenant matrix
RH_LOAD=baseline scripts/run.sh load     # opt-in load profile
scripts/sweep.sh                         # remove leftover autotest-* data
# report: reports/api/<runid>/dashboard/index.html
```

Track A (UI):

```bash
npm install
npx playwright install --with-deps
cp .env.example .env            # then fill in values
npm run test:smoke              # RH_SUITE=smoke
npm run test:regression
npm run test:full
npm run sweep                   # remove leftover autotest-* data
npx playwright show-report
```

## CI

- Services: app brought up with `docker compose up -d --build` (needs `JWT_SECRET`); wait until the web URL responds.
- Credentials from CI secrets; reports and traces uploaded as artifacts on failure.
- Track B runs as a separate job: functional suite on pull requests, load profiles nightly or on demand, JTL and HTML dashboard uploaded as artifacts.
- Pull requests run `smoke`; nightly runs `full` with all browsers and visual/a11y suites.

## Open questions

- Whether load tests may ever run against staging, and the agreed thresholds.
- Whether the JMeter WebSocket plugin is acceptable or WebSocket checks stay in the UI track only.
- Staging URL and whether a dedicated test super admin exists there.
- Whether Cloudinary and Google OAuth are stubbed at the network layer (assumed yes).
- Visual baselines: stored in-repo or in CI artifact storage.
