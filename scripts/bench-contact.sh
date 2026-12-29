#!/bin/sh
# L12: times contact checking on a 60,000 triangle body, in the same engine Chrome uses.
set -eu
cd "$(dirname "$0")/.."
. scripts/toolchain.sh
mkdir -p build
blood build bench --target wasm32-unknown-unknown --emit cdylib -o build/bench.wasm
node scripts/bench-contact.mjs
