#!/usr/bin/env bash
set -euo pipefail

root="/app"

if [[ -z "${PREVIEW_HOST:-}" && -z "${PUBLIC_HOST:-}" ]]; then
  meta_ip="$(curl -sf --max-time 2 http://169.254.169.254/latest/meta-data/public-ipv4 2>/dev/null || true)"
  if [[ -n "$meta_ip" ]]; then
    export PREVIEW_HOST="$meta_ip"
    echo "Detected EC2 public IP; PREVIEW_HOST=${PREVIEW_HOST}"
    echo "Set PREVIEW_HOST in backend/.env so preview URLs stay stable across restarts."
  fi
fi

export PREVIEW_PROBE_HOST="${PREVIEW_PROBE_HOST:-127.0.0.1}"
export WORKSPACE_DIR="${WORKSPACE_DIR:-/app/workspace}"
export SAFI_TEMPLATE_DIR="${SAFI_TEMPLATE_DIR:-/app/safi-root-template/template}"
export PORT="${PORT:-3000}"

cleanup() {
  for pid in $(jobs -p); do
    kill "$pid" 2>/dev/null || true
  done
}
trap cleanup EXIT INT TERM

preview_host="${PUBLIC_HOST:-${PREVIEW_HOST:-localhost}}"

(cd "$root/safi-root-template/template" && npm run dev -- --host 0.0.0.0) &
(cd "$root/backend" && npm run start) &

echo "SPA builder:  http://${preview_host}:${PORT}/"
echo "SAFI preview: http://${preview_host}:5173/"
echo "Open EC2 security group ports ${PORT} and 5173."

wait