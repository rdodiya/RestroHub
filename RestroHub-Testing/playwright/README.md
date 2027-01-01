# RestroHub Track A: browser tests (Playwright)

Signs in with only super admin credentials, creates a throwaway tenant `autotest-<runid>` through the UI,
runs the TESTING-PRD section 6 flows and writes a redacted report. Track B (API/JMeter) lives in
`../api-jmeter/` and is separate. Status, findings and local setup: [STATUS.md](STATUS.md).

## Run

The backend (needs `JWT_SECRET`, dev profile on local SQL Server) and the Vite frontend must already be
running; the steps are under "How to run Track A locally" in [STATUS.md](STATUS.md).

```bash
npm install && npx playwright install chromium
cp .env.example .env            # git-ignored; fill in the values below
RH_SUITE=smoke npm test         # < 10 min, includes the ~70 s tenant bootstrap
RH_SUITE=full npx playwright test tests/menu --project=chromium
npm run test:unit               # env, redaction, reporter, acceptance helpers
npm run verify:acceptance       # after a run: flows, report files, secrets, seeded @p0 failure
npm run sweep                   # remove autotest-* leftovers of a crashed run, through the UI
```

## Inputs (environment, never committed)

| Variable | Meaning |
|---|---|
| `RH_SA_EMAIL`, `RH_SA_PASSWORD` | super admin login (required) |
| `RH_WEB_URL` | app under test (required; unreachable or unlisted host fails at startup) |
| `RH_SUITE` | `smoke` (default), `regression`, `full` |
| `RH_BROWSERS` | `chromium` (default), `firefox`, `webkit` |
| `RH_MOBILE=1` | adds the `pixel7` and `iphone14` projects (`@smoke` only) |
| `RH_ALLOW_WRITES` | true on localhost, must be explicit elsewhere |
| `RH_ALLOWED_HOSTS` | extra hosts besides `localhost` |
| `RH_TEST_USER_PASSWORD` | password for the created users (random when empty) |
| `RH_LIVE=1` | headed, slowed down, one worker; `RH_LIVE_PAUSE=1` pauses at `liveStep` calls; asks for missing credentials once |
| `DB_PASSWORD`, `RH_DB_*` | local dev SQL Server, for the few setup/cleanup steps the UI has no control for (see STATUS.md) |

## Tags

`@p0 @p1 @p2` priority (severity in `findings.json`), `@smoke @regression` suite, `@flow-6.x` flow,
`@expected-fail` a known product defect (the test asserts the correct behaviour and is wrapped in
`test.fail`; when the product is fixed it shows as an unexpected pass: remove the wrapper).
`test.fixme` marks something the UI or environment cannot do yet; each has a reason in the file.

## Reports

`reports/<runid>/`: `html/index.html`, `junit.xml`, `results.json`, `findings.json`
(test, flow, priority, severity, step, area frontend/backend, `flaky: true` when it passed on retry),
`coverage.md` (flow table from `coverage/flows.json` plus results). Text files are scrubbed of the
passwords and JWTs. Traces and videos cannot be scrubbed, so the specs that type the super admin
password turn them off. `.auth/` holds saved login state (JWTs) and is git-ignored.

## Rules the code keeps

No fixed sleeps, role-based locators, one page object per screen, tests independent and parallel safe.
Login, register and forgot-password allow 10 POSTs a minute per IP: `src/support/authGate.ts` queues
behind that limit, so do not run two suites against the same API at once. Only data named
`autotest-<runid>` is changed or removed. Third parties (Google, Cloudinary, UPI apps) are stubbed at
the network layer.

## CI

`.github/workflows/track-a-ui.yml`: manual dispatch (suite, browsers) and a nightly `full` run. Needs
secrets `RH_SA_EMAIL`, `RH_SA_PASSWORD` and variable `RH_WEB_URL`; uploads `reports/` and traces.
