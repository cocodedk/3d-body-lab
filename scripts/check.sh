#!/bin/sh
# Every check. Lanes that don't need each other run side by side; a failed lane prints its output.
# Blood reruns only the tests a change can reach. `scripts/check.sh smoke` runs only that browser test, for a commit.
set -eu
cd "$(dirname "$0")/.."
. scripts/toolchain.sh
browser_tests=${1:-}
logs=$(mktemp -d)
trap 'rm -r "$logs"' EXIT

plan() { python3 scripts/check_plan.py && python3 -m unittest discover -s scripts -p 'test_*.py' -q; }
rules() { blood test && blood check && blood lint; }
types() { npx tsc -p web; }
page() { scripts/build-core.sh && node --test scripts/*.test.mjs && npx vite build web --logLevel warn && npx playwright test $browser_tests; }

lanes="plan rules types page"
for lane in $lanes; do
  ("$lane" >"$logs/$lane" 2>&1 && touch "$logs/$lane.ok") &
done
wait

failed=0
for lane in $lanes; do
  if [ -e "$logs/$lane.ok" ]; then
    echo "ok: $lane $(sed -n -e 's/^ok listed=[0-9]* \(.*\)/(\1)/p' -e 's/^ *\([0-9]* passed\).*/(\1)/p' "$logs/$lane")"
  else
    failed=1
    echo "FAILED: $lane"
    cat "$logs/$lane"
  fi
done
exit "$failed"
