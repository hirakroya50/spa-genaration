#!/usr/bin/env bash
set -euo pipefail

root="$(cd "$(dirname "$0")/.." && pwd)"
cd "$root"

if [[ ! -f backend/.env ]]; then
  echo "Copy backend/.env.example to backend/.env and set PREVIEW_HOST, Supabase, and API keys." >&2
  exit 1
fi

exec docker compose up --build "$@"