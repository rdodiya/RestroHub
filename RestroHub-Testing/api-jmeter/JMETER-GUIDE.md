# Track B: JMeter API tests, guide

Spec: `../TESTING-PRD.md` section 13. This guide covers what the suite does today (stage 1) and how to run it by hand on a local machine.

## 1. What it covers

| Area | What is checked | Where |
|---|---|---|
| Health | `GET /actuator/health` returns 200 and `"status":"UP"` | `plans/master.jmx` (setup) |
| Login per role | SUPER_ADMIN, ADMIN, MANAGER, STAFF each log in; token is kept for the matrix. Roles without credentials are skipped (SUPER_ADMIN is required) | `plans/master.jmx`, `data/roles.csv` |
| Negative login contract | 9 bad logins: wrong password, unknown user, empty body, blank fields, short username, malformed JSON, SQL-like and script-like input, oversize password. Each must return the expected 400/401 and no stack trace or internals in the body | `plans/fragments/auth.jmx`, `data/auth-negative.csv` |
| Role / auth matrix | 23 role x method x path rows. No token and tampered token get 403; STAFF cannot write; only SUPER_ADMIN reaches `/secure/api/v1/admin/**`; every role can read branches | `plans/fragments/matrix.jmx`, `data/endpoint-matrix.csv` |

Not covered yet (planned): CRUD per feature, tenant isolation by id, refresh/logout, CORS and security headers, WebSocket, load profiles (`baseline`, `soak`), cleanup/sweep, JUnit XML.

Safety: the suite writes no data. Forbidden-write rows are rejected by the server. It refuses to run against hosts other than `localhost`, `127.0.0.1` or `RH_ALLOWED_HOSTS`. Request bodies and headers are not saved to the results file, so passwords and tokens do not land in reports.

## 2. Install and configure

### 2.1 Java
JMeter 5.6.3 needs Java 8 or newer. The repo uses Java 21, so use that.
```bash
java -version
```

### 2.2 JMeter
1. Download the binary zip `apache-jmeter-5.6.3.zip` from https://jmeter.apache.org/download_jmeter.cgi.
2. Unzip it, for example to `D:\Software\apache-jmeter-5.6.3`.
3. Check it runs:
   ```bash
   /d/Software/apache-jmeter-5.6.3/bin/jmeter --version      # Git Bash
   D:\Software\apache-jmeter-5.6.3\bin\jmeter.bat --version  # cmd / PowerShell
   ```
4. Set `JMETER_HOME` to the unzipped folder, or put its `bin` on `PATH`.

No extra plugins are needed for stage 1.

### 2.3 Run the backend locally
From `RestroHub/` (Java 21, PostgreSQL running, database `RestroHub_DB`):
```bash
export JWT_SECRET=<any long random string>
export MANAGEMENT_HEALTH_MAIL_ENABLED=false   # local dev has no mail server, otherwise health is DOWN
./gradlew bootRun
curl http://localhost:8181/restroly/actuator/health      # {"status":"UP"}
```

### 2.4 Test users
Load the dev seed once (see the root `CLAUDE.md`):
```bash
psql -U postgres -d RestroHub_DB -f scripts/db/01_seed_users.sql
```
Password for every seed user is `Test@1234`. Logins use the email as the username:
`superadmin@restroly.test`, `admin.a@restroly.test`, `manager.a@restroly.test`, `staff.a@restroly.test`.

### 2.5 Environment file
```bash
cd RestroHub-Testing/api-jmeter
cp .env.example .env     # .env is git-ignored; never commit it
```
Fill in:

| Variable | Required | Meaning |
|---|---|---|
| `RH_API_URL` | yes | `http://localhost:8181/restroly` (no `/api/v1`, no trailing slash) |
| `RH_SA_EMAIL`, `RH_SA_PASSWORD` | yes | super admin login |
| `RH_ADMIN_EMAIL` / `_PASSWORD`, `RH_MANAGER_*`, `RH_STAFF_*` | no | enable that role's matrix rows; unset rows are skipped |
| `RH_ALLOWED_HOSTS` | no | extra hosts allowed besides localhost |

## 3. Run it

### 3.1 With the script (recommended)
```bash
cd RestroHub-Testing/api-jmeter
export JMETER_HOME=/d/Software/apache-jmeter-5.6.3
scripts/run.sh functional
```
`run.sh` reads `.env`, validates inputs and the host, checks health, runs JMeter without the GUI, builds the dashboard, and exits non-zero if any assertion failed. It needs a bash shell (Git Bash on Windows). A full run takes about 2 minutes.

Output: `reports/api/<runid>/` with `results.jtl`, `jmeter.log` and `dashboard/index.html`. Open the dashboard in a browser. The last line printed shows `errors=N`; `errors=0` means everything passed.

### 3.2 Without the script (plain JMeter)
Environment variables must be set first (`RH_API_URL`, `RH_SA_EMAIL`, `RH_SA_PASSWORD`, optional role ones), and the command must be run from the `api-jmeter` folder because the plan uses relative paths:
```bash
cd RestroHub-Testing/api-jmeter
"$JMETER_HOME/bin/jmeter" -n -t plans/master.jmx -l reports/api/manual/results.jtl -e -o reports/api/manual/dashboard
```
The output folder must not already exist or be empty. Add `-Jlogin_delay_ms=6500` to change the login pacing.

### 3.3 Editing plans in the GUI
```bash
"$JMETER_HOME/bin/jmeter" -t plans/master.jmx     # start it from api-jmeter so relative paths resolve
```
Use the GUI to author and inspect only. Run tests in non-GUI mode. Environment variables must be set in the same shell before launching.

## 4. Reading results
- Dashboard: `reports/api/<runid>/dashboard/index.html`, Statistics table lists every request with its error count.
- `results.jtl`: one row per request. Failed rows have `success=false` and a `failureMessage` such as `code expected to contain /^403$/`.
- A failed matrix row means the server returned a different status than `data/endpoint-matrix.csv` expects: either a real permission bug or an outdated row.

## 5. Adding test cases
- New negative login: add a row to `data/auth-negative.csv` (`name,body,expected`; JSON quotes doubled, expected is a regex on the status code).
- New role/endpoint check: add a row to `data/endpoint-matrix.csv` (`role,method,path,body,expected`). Roles: `SUPER_ADMIN`, `ADMIN`, `MANAGER`, `STAFF`, `ANONYMOUS` (no token), `TAMPERED` (bad token). Keep rows read-only or forbidden-only until the cleanup stage exists.
- New feature area: add a fragment under `plans/fragments/`, include it from a thread group in `master.jmx`.

## 6. Troubleshooting

| Symptom | Cause and fix |
|---|---|
| `health check failed` | Backend not running, wrong `RH_API_URL`, or health is DOWN because of the mail indicator: start the backend with `MANAGEMENT_HEALTH_MAIL_ENABLED=false` |
| `host ... is not allow-listed` | Add the host to `RH_ALLOWED_HOSTS` (only for environments you may test) |
| `jmeter not found` | Set `JMETER_HOME` or add JMeter `bin` to `PATH` |
| Many 429 responses | Backend limits auth POSTs to 10 per 60 s per IP. Wait a minute, and keep `login_delay_ms` at 6500 or higher |
| `login SUPER_ADMIN` fails with 401 | Wrong credentials, or seed users not loaded |
| 404 on every request | `RH_API_URL` wrong, for example includes `/api/v1` or a different context path |
| 4xx requests shown as failed in a custom plan | JMeter treats 4xx as errors; add a Response Assertion on the status code with "Ignore Status" ticked |
| Dashboard folder error | The `-o` folder already exists and is not empty; use a new one |
