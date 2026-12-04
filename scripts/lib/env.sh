# Shared helpers for dev scripts. Source from bash; do not execute directly.

read_backend_env_var() {
  local key="$1"
  local env_file="$2"
  if [[ -n "${!key-}" ]]; then
    printf '%s' "${!key}"
    return 0
  fi
  if [[ ! -f "$env_file" ]]; then
    return 0
  fi
  local line
  line="$(grep -E "^${key}=" "$env_file" 2>/dev/null | tail -n 1 || true)"
  if [[ -z "$line" ]]; then
    return 0
  fi
  local value="${line#*=}"
  value="${value%$'\r'}"
  if [[ "$value" == \"*\" && "$value" == *\" ]]; then
    value="${value:1:${#value}-2}"
  elif [[ "$value" == \'*\' && "$value" == *\' ]]; then
    value="${value:1:${#value}-2}"
  fi
  printf '%s' "$value"
}

is_loopback_host() {
  local host
  host="$(printf '%s' "$1" | tr '[:upper:]' '[:lower:]')"
  [[ -z "$host" || "$host" == "localhost" || "$host" == "127.0.0.1" || "$host" == "::1" ]]
}

public_host_for_urls() {
  local env_file="$1"
  local host
  host="$(read_backend_env_var PUBLIC_HOST "$env_file")"
  if [[ -z "$host" ]]; then
    host="$(read_backend_env_var PREVIEW_HOST "$env_file")"
  fi
  if [[ -z "$host" ]]; then
    host="localhost"
  fi
  printf '%s' "$host"
}

vite_bind_needs_public() {
  local env_file="$1"
  local host
  host="$(public_host_for_urls "$env_file")"
  if is_loopback_host "$host"; then
    return 1
  fi
  return 0
}