#!/bin/sh
set -eu
ROOT=$(CDPATH= cd -- "$(dirname -- "$0")/.." && pwd)
if [ "$(uname -s)" != "Linux" ]; then echo "This setup script is for Linux." >&2; exit 2; fi
if ! command -v node >/dev/null 2>&1; then echo "Install Node.js 22 or newer, then rerun." >&2; exit 2; fi
NODE_MAJOR=$(node -p 'Number(process.versions.node.split(".")[0])')
if [ "$NODE_MAJOR" -lt 22 ]; then echo "ORCA requires Node.js 22 or newer (found $(node --version))." >&2; exit 2; fi
if [ "${ORCA_SETUP_CHECK_ONLY:-0}" = "1" ]; then echo "Linux setup preflight passed on $(uname -r) with Node $(node --version). Dependencies were not changed."; exit 0; fi
cd "$ROOT"
npm ci
if [ "${ORCA_INSTALL_CHROMIUM:-0}" = "1" ]; then npx playwright install chromium; fi
echo "Dependencies installed. Run: node bin/orca.mjs start"
echo "Linux setup is not yet verified on a supported distribution. Chromium may need distro libraries."
