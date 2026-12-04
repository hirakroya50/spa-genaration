#!/usr/bin/env bash
set -euo pipefail

root="$(cd "$(dirname "$0")/.." && pwd)"
env_file="$root/backend/.env"
# shellcheck source=lib/env.sh
source "$root/scripts/lib/env.sh"

preview_host="$(read_backend_env_var PREVIEW_HOST "$env_file")"
public_host="$(read_backend_env_var PUBLIC_HOST "$env_file")"

if [[ -z "$preview_host" && -z "$public_host" ]]; then
  meta_ip="$(curl -sf --max-time 2 http://169.254.169.254/latest/meta-data/public-ipv4 2>/dev/null || true)"
  if [[ -n "$meta_ip" ]]; then
    export PREVIEW_HOST="$meta_ip"
    echo "Detected EC2 public IP; using PREVIEW_HOST=${PREVIEW_HOST}"
    echo "Add PREVIEW_HOST=${PREVIEW_HOST} to backend/.env so preview URLs stay correct after restart."
  else
    echo "Set PREVIEW_HOST (and optionally PUBLIC_HOST) in backend/.env or the environment." >&2
    echo "Example: PREVIEW_HOST=3.x.x.x ./scripts/ec2-dev.sh" >&2
    exit 1
  fi
elif [[ -n "$preview_host" ]]; then
  export PREVIEW_HOST="$preview_host"
elif [[ -n "$public_host" ]]; then
  export PREVIEW_HOST="$public_host"
fi

exec "$root/scripts/dev.sh"