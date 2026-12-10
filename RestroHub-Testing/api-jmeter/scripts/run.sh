#!/usr/bin/env bash
# Track B runner. Usage: scripts/run.sh functional
# Needs: RH_API_URL, RH_SA_EMAIL, RH_SA_PASSWORD (env or ./.env). JMeter via $JMETER_HOME or PATH.
set -euo pipefail
cd "$(dirname "$0")/.."

[ -f .env ] && { set -a; . ./.env; set +a; }
MODE="${1:-functional}"
[ "$MODE" = functional ] || { echo "only 'functional' exists so far (load profiles: later milestone)"; exit 2; }

for v in RH_API_URL RH_SA_EMAIL RH_SA_PASSWORD; do
  [ -n "${!v:-}" ] || { echo "missing required env var $v"; exit 2; }
done
export RH_API_URL="${RH_API_URL%/}"

host="$(echo "$RH_API_URL" | sed -E 's#^https?://([^/:]+).*#\1#')"
case ",localhost,127.0.0.1,${RH_ALLOWED_HOSTS:-}," in
  *",$host,"*) ;;
  *) echo "host '$host' is not allow-listed (localhost, 127.0.0.1, RH_ALLOWED_HOSTS)"; exit 2;;
esac

curl -fsS "$RH_API_URL/actuator/health" | grep -q '"status" *: *"UP"' \
  || { echo "health check failed at $RH_API_URL/actuator/health"; exit 3; }

JMETER="${JMETER_HOME:+$JMETER_HOME/bin/}jmeter"
command -v "$JMETER" >/dev/null || { echo "jmeter not found: set JMETER_HOME or add it to PATH"; exit 2; }

RUN="$(date +%Y%m%d-%H%M%S)"
OUT="reports/api/$RUN"; mkdir -p "$OUT"
# request/response bodies and headers are not saved to the JTL (JMeter default), so no token or password can land there.
"$JMETER" -n -t plans/master.jmx -l "$OUT/results.jtl" -j "$OUT/jmeter.log" -e -o "$OUT/dashboard" \
  -Jjmeter.save.saveservice.output_format=csv

errors="$(sed -n '/"Total"/,/}/p' "$OUT/dashboard/statistics.json" | grep -o '"errorCount" *: *[0-9]*' | grep -o '[0-9]*$')"
echo "run $RUN: errors=$errors  report: $OUT/dashboard/index.html"
[ "${errors:-1}" -eq 0 ]
