#!/bin/sh
# P02: writes both exchange arms and checks them with two readers that share no code with the writer.
set -eu
cd "$(dirname "$0")/.."
. scripts/toolchain.sh
mkdir -p build
blood build tools -o build/fixtures
./build/fixtures
node scripts/check-exchange.mjs
