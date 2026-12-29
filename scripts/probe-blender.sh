#!/bin/sh
# I01 and P03: takes the skinned arm through Blender and back, and measures it at every stage.
set -eu
cd "$(dirname "$0")/.."
OUT="$PWD/build/blender"
mkdir -p "$OUT"
blender --background --factory-startup --python-exit-code 1 --python probes/blender_arm.py -- \
  "$PWD/fixtures/arm-skinned.glb" "$PWD/fixtures/arm-landmarks.json" "$OUT" >"$OUT/probe.log" 2>&1 \
  || { tail -20 "$OUT/probe.log"; exit 1; }
sed -n '/^PROBE/p' "$OUT/probe.log"
node scripts/check-return.mjs build/blender/arm-from-blender.glb
