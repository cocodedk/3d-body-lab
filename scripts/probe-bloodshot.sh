#!/bin/sh
# Puts Clang on the path for scripts/probe-bloodshot.mjs, which says what it does.
set -eu
cd "$(dirname "$0")/.."
. scripts/toolchain.sh
exec node scripts/probe-bloodshot.mjs "$@"
