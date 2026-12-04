#!/usr/bin/env bash
set -euo pipefail

root="$(cd "$(dirname "$0")/.." && pwd)"
env_file="$root/backend/.env"
# shellcheck source=lib/env.sh
source "$root/scripts/lib/env.sh"

cleanup() {
  for pid in $(jobs -p); do
    kill "$pid" 2>/dev/null || true
  done
}
trap cleanup EXIT INT TERM

public_host="$(public_host_for_urls "$env_file")"
port="$(read_backend_env_var PORT "$env_file")"
port="${port:-3000}"

vite_extra=()
if vite_bind_needs_public "$env_file"; then
  vite_extra=(--host 0.0.0.0)
fi

(cd "$root/safi-chat" && npm run build)
(cd "$root/safi-chat" && npm run build -- --watch) &
(cd "$root/backend" && npm run dev) &
(cd "$root/safi-root-template/template" && npm run dev -- "${vite_extra[@]}") &

if [[ -d "$root/kolkata-coffee-temp/template" ]]; then
  (cd "$root/kolkata-coffee-temp/template" && npm run dev -- --port 5183 "${vite_extra[@]}") &
fi

echo "SPA builder: http://${public_host}:${port}/"
echo "SAFI preview: http://${public_host}:5173/"
if [[ -d "$root/kolkata-coffee-temp/template" ]]; then
  echo "Kolkata preview: http://${public_host}:5183/"
fi
if vite_bind_needs_public "$env_file"; then
  echo "Remote preview: PREVIEW_HOST/PUBLIC_HOST=${public_host} (Vite bound to 0.0.0.0)."
  echo "Open security group ports ${port}, 5173 (and 5183 if used)."
fi
echo "Ctrl+C stops all processes."

wait