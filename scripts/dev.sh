#!/usr/bin/env bash
set -euo pipefail

root="$(cd "$(dirname "$0")/.." && pwd)"

cleanup() {
  for pid in $(jobs -p); do
    kill "$pid" 2>/dev/null || true
  done
}
trap cleanup EXIT INT TERM

(cd "$root/safi-chat" && npm run build)
(cd "$root/safi-chat" && npm run build -- --watch) &
(cd "$root/backend" && npm run dev) &
(cd "$root/safi-root-template/template" && npm run dev) &
(cd "$root/kolkata-coffee-temp/template" && npm run dev) &

echo "SPA builder: http://localhost:3000/"
echo "SAFI preview: http://localhost:5173/"
echo "Kolkata preview: http://localhost:5183/"
echo "Ctrl+C stops all three processes."

wait
