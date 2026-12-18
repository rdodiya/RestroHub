# Track B: JMeter API tests

Spec: `../TESTING-PRD.md` section 13. Stage 1 (this folder): health, login per role, negative-login contract, role/auth matrix.

```bash
cp .env.example .env     # fill RH_SA_EMAIL / RH_SA_PASSWORD (login "username" is the user's email)
JMETER_HOME=/path/to/apache-jmeter-5.6.3 scripts/run.sh functional
# report: reports/api/<runid>/dashboard/index.html ; exit code != 0 if any assertion failed
```

- `plans/master.jmx` runs setup (health, login per role -> token shared as JMeter property), then includes `plans/fragments/*.jmx`.
- `data/endpoint-matrix.csv`: `role,method,path,body,expected` (expected is a regex on the status). Roles without `RH_<ROLE>_EMAIL/PASSWORD` set are skipped. `ANONYMOUS` sends no token, `TAMPERED` sends a bad one.
- Matrix is read-only/forbidden-only: no data is written yet, so no cleanup is needed.
- Author in the JMeter GUI, run only non-GUI. Run from this folder (Include paths are relative).

## Gotchas found while building
- Backend limits auth POSTs to 10 per 60 s per IP (`SPAM_RATE_LIMIT_*`); the plan waits 6.5 s before each login (`-Jlogin_delay_ms`). A full run takes ~2 min.
- `/actuator/health` is `DOWN` locally when no mail server is configured (mail indicator). Start the backend with `MANAGEMENT_HEALTH_MAIL_ENABLED=false`.
- JMeter marks 4xx as failures unless the assertion has "Ignore Status"; the fragments already do.
- Matrix "allowed" rows only assert 200 on id-less GETs; id-based allow/deny (tenant isolation) comes with the bootstrap stage.
