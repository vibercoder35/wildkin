#!/usr/bin/env bash
# Run Wildkin's Playwright e2e suite on Ubuntu 24.04 x64 without root.
# Extra arguments go to Playwright, for example: scripts/e2e-local.sh e2e/smoke.spec.ts
set -euo pipefail

cd "$(dirname "${BASH_SOURCE[0]}")/.."

# shellcheck source=/dev/null
. /etc/os-release
if [[ "${ID:-}" != "ubuntu" || "${VERSION_ID:-}" != "24.04" || "$(uname -m)" != "x86_64" ]]; then
  echo "e2e-local: this script unpacks Ubuntu 24.04 x64 packages for Chromium." >&2
  echo "On another system, run: npx playwright install --with-deps chromium" >&2
  exit 1
fi

for tool in npm npx apt-get dpkg-deb; do
  if ! command -v "$tool" >/dev/null 2>&1; then
    echo "e2e-local: missing required command: $tool" >&2
    exit 1
  fi
done

work_dir="${TMPDIR:-/tmp}/wildkin-e2e"
libs_dir="$work_dir/libs"
fonts_dir="$work_dir/fonts"
apt_dir="$work_dir/apt"
ready_file="$work_dir/.ready"

setup_libs() {
  if [[ -f "$ready_file" && -d "$libs_dir/usr/lib/x86_64-linux-gnu" && -f "$fonts_dir/fonts.conf" ]]; then
    return
  fi

  echo "e2e-local: unpacking Chromium libraries and fonts into $work_dir"
  rm -rf "$work_dir"
  mkdir -p \
    "$apt_dir/etc/apt/apt.conf.d" \
    "$apt_dir/etc/apt/preferences.d" \
    "$apt_dir/etc/apt/sources.list.d" \
    "$apt_dir/var/lib/apt/lists/partial" \
    "$apt_dir/var/lib/dpkg" \
    "$apt_dir/var/cache/apt/archives/partial" \
    "$libs_dir" \
    "$fonts_dir/cache"

  cp /var/lib/dpkg/status "$apt_dir/var/lib/dpkg/status"
  if [[ -f /etc/apt/sources.list ]]; then
    cp /etc/apt/sources.list "$apt_dir/etc/apt/sources.list"
  fi
  cp -a /etc/apt/sources.list.d/. "$apt_dir/etc/apt/sources.list.d/"

  local apt_conf="$apt_dir/apt.conf"
  cat > "$apt_conf" <<EOF
Dir "$apt_dir";
Dir::State::status "$apt_dir/var/lib/dpkg/status";
Acquire::Languages "none";
EOF

  APT_CONFIG="$apt_conf" apt-get update
  APT_CONFIG="$apt_conf" apt-get --download-only --yes --no-install-recommends install \
    libasound2t64 libatk-bridge2.0-0t64 libatk1.0-0t64 libatspi2.0-0t64 \
    libcairo2 libcups2t64 libdbus-1-3 libdrm2 libgbm1 libglib2.0-0t64 \
    libnspr4 libnss3 libpango-1.0-0 libx11-6 libxcb1 libxcomposite1 \
    libxcursor1 libxdamage1 libxext6 libxfixes3 libxi6 libxkbcommon0 \
    libxrandr2 libxtst6 libfontconfig1 libfreetype6 fontconfig \
    fonts-dejavu-core fonts-dejavu-mono

  local deb
  for deb in "$apt_dir"/var/cache/apt/archives/*.deb; do
    dpkg-deb -x "$deb" "$libs_dir"
  done

  cat > "$fonts_dir/fonts.conf" <<EOF
<?xml version="1.0"?>
<!DOCTYPE fontconfig SYSTEM "urn:fontconfig:fonts.dtd">
<fontconfig>
  <dir>$libs_dir/usr/share/fonts</dir>
  <dir>/usr/share/fonts</dir>
  <cachedir>$fonts_dir/cache</cachedir>
  <config></config>
</fontconfig>
EOF

  rm -rf "$apt_dir"
  : > "$ready_file"
}

npm ci
npx playwright install chromium --only-shell
setup_libs

export LD_LIBRARY_PATH="$libs_dir/usr/lib/x86_64-linux-gnu"
export FONTCONFIG_FILE="$fonts_dir/fonts.conf"
unset FONTCONFIG_PATH

npm run test:e2e -- "$@"
