#!/usr/bin/env bash
# =========================================================================
#  SENPEGINO — Auto setup & run (Linux / macOS)
#  It starts the local server AND auto-opens your browser to the site.
#  The admin panel is at the "Admin" button (top-right) or #admin.
#  Usage:  ./setup.sh        (install deps + start + open browser)
#          ./setup.sh --serve   (just start the server)
# =========================================================================
set -e
cd "$(dirname "$0")"

MODE="${1:-all}"

echo ""
echo "  ✦ SENPEGINO — auto setup ✦"
echo "  --------------------------"
echo "  Zero-dependency static web app — runs on any host & GitHub Pages."
echo ""

PORT="${PORT:-8000}"
URL="http://localhost:${PORT}"

# Pick a static server tool
SERVER=""
if command -v python3 >/dev/null 2>&1; then
  SERVER="python3 -m http.server ${PORT} --bind 0.0.0.0"
elif command -v python >/dev/null 2>&1; then
  SERVER="python -m SimpleHTTPServer ${PORT}"
elif command -v npx >/dev/null 2>&1; then
  SERVER="npx -y serve -l ${PORT} ."
else
  echo "  ✗ No server tool found. Install Python 3 or Node.js, then re-run."
  exit 1
fi

# Auto-open browser (best-effort) in the background
echo "  ▶ Opening browser: ${URL}"
( sleep 1
  if command -v xdg-open >/dev/null 2>&1; then xdg-open "$URL"
  elif command -v open >/dev/null 2>&1; then open "$URL"
  elif command -v start >/dev/null 2>&1; then start "$URL"
  fi
) >/dev/null 2>&1 &

echo "  ✓ Server starting..."
echo "  ▶ Site:      ${URL}"
echo "  ▶ Admin:     ${URL}/#admin   (login: admin / admin123)"
echo "  ▶ Forgot:    run reset-admin.cmd / see RESET_ADMIN.txt"
echo "  ▶ Press Ctrl+C to stop."
echo ""
$SERVER
