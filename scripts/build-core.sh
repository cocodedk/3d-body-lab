#!/bin/sh
# Builds the Blood core into the WebAssembly file the page loads.
set -eu
cd "$(dirname "$0")/.."
. scripts/toolchain.sh
mkdir -p web/public
blood build bridge --target wasm32-unknown-unknown --emit cdylib -o web/public/core.wasm
