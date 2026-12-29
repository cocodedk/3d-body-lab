#!/bin/sh
# The pinned Blood and Clang. Sourced by the other scripts; `scripts/toolchain.sh install` fetches them.
BLOOD_VERSION=0.0.26
BLOOD_SHA256=48d8559540831112ae35d5699db990eec5176566eee8e3ac29505fd34e62c1e6
LLVM_VERSION=21
TOOLS="${LIMB_TOOLS:-$HOME/.local/opt}"
BLOOD_DIR="$TOOLS/blood-$BLOOD_VERSION"
LLVM_DIR="$TOOLS/llvm-$LLVM_VERSION"
LLVM_BIN="$LLVM_DIR/usr/lib/llvm-$LLVM_VERSION/bin"

install_blood() {
  archive="blood-$BLOOD_VERSION-linux-x86_64.tar.gz"
  curl -fsSLo "$tmp/$archive" "https://github.com/anomalyco/blood/releases/download/v$BLOOD_VERSION/$archive"
  echo "$BLOOD_SHA256  $tmp/$archive" | sha256sum -c --quiet
  mkdir -p "$BLOOD_DIR"
  tar xzf "$tmp/$archive" -C "$BLOOD_DIR"
  chmod -R go-w "$BLOOD_DIR"
}

# apt checks each package against Ubuntu's signed index; dpkg -x unpacks it without root.
install_llvm() {
  v=$LLVM_VERSION
  (cd "$tmp" && apt-get download "clang-$v" "lld-$v" "llvm-$v" "llvm-$v-linker-tools" \
    "libclang-cpp$v" "libclang-common-$v-dev" "libclang1-$v" "libllvm$v")
  mkdir -p "$LLVM_DIR"
  for package in "$tmp"/*.deb; do dpkg -x "$package" "$LLVM_DIR"; done
}

if [ "${1:-}" = install ]; then
  set -eu
  tmp=$(mktemp -d)
  trap 'rm -r "$tmp"' EXIT
  [ -x "$BLOOD_DIR/blood" ] || install_blood
  [ -x "$LLVM_BIN/clang" ] || install_llvm
fi

export PATH="$BLOOD_DIR:$LLVM_BIN:$PATH"
export LD_LIBRARY_PATH="$LLVM_DIR/usr/lib/x86_64-linux-gnu${LD_LIBRARY_PATH:+:$LD_LIBRARY_PATH}"
export BLOOD_CC="$LLVM_BIN/clang" BLOOD_WASM_LD="$LLVM_BIN/wasm-ld"
