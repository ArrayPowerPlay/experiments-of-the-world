#!/usr/bin/env bash
#
# Local helper for Debian/Ubuntu machines where Playwright's Chromium fails to start because
# "libasound.so.2" is missing and administrator rights are not available.
#
# It downloads the official distribution package WITHOUT installing it and unpacks the library
# into .work/browser-libs (git-ignored). playwright.config.ts picks that folder up when it exists.
# With administrator rights, prefer: npx playwright install-deps chromium
set -euo pipefail

root="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
target="$root/.work/browser-libs"
download="$(mktemp -d)"
trap 'rm -r "$download"' EXIT

# The package was renamed in Ubuntu 24.04 / Debian 13; fall back to the older name.
cd "$download"
apt-get download libasound2t64 || apt-get download libasound2
dpkg-deb --extract ./*.deb unpacked

mkdir -p "$target"
find unpacked -name 'libasound.so.2*' -exec cp --no-dereference {} "$target/" \;
ls "$target"
