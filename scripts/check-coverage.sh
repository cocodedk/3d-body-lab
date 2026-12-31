#!/bin/sh
# How much of the page the browser tests run: `scripts/check-coverage.sh`, by hand, a few minutes.
# It builds the page with a source map, runs every browser test with Bloodwright while Chromium records which code ran, and
# prints the lines of web/src that ran and that never did. Anything below every line, or a failed test, ends it with 1.
set -eu
cd "$(dirname "$0")/.."
out=build/coverage
mkdir -p "$out/raw"
rm -f "$out"/raw/*.json
scripts/build-core.sh
# The MCP tests open the usual build.
npx vite build web --logLevel warn
npx vite build web --outDir "../$out/dist" --emptyOutDir --sourcemap --minify false --logLevel warn
status=0
COVERAGE_DIR="$PWD/$out/raw" npx bloodwright test -c coverage.config.js || status=1
node scripts/coverage-report.mjs "$out" || status=1
exit "$status"
