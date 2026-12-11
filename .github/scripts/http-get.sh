#!/usr/bin/env bash
# GET a URL for the deploy checks, backing off when the host rate-limits
# (HTTP 429) or briefly fails (5xx, timeouts). DreamHost answers 429 when
# several deploys check the site in quick succession.
#   http-get.sh URL            prints the body, exits non-zero on failure
#   http-get.sh --status URL   prints only the final HTTP status code
set -uo pipefail
mode=body
if [ "${1:-}" = "--status" ]; then mode=status; shift; fi
url="$1"
out="$(mktemp)"
delay=5
code=000
for attempt in 1 2 3 4 5 6 7 8; do
  headers="$(mktemp)"
  code="$(curl -sS -o "$out" -D "$headers" -w '%{http_code}' --max-time 20 "$url" 2>/dev/null || true)"
  [ -z "$code" ] && code=000
  case "$code" in
    429|5??|000)
      retry="$(awk 'tolower($1)=="retry-after:"{print $2+0}' "$headers" | tail -1)"
      wait="${retry:-$delay}"; [ "$wait" -gt 60 ] 2>/dev/null && wait=60; [ "$wait" -lt 1 ] 2>/dev/null && wait=$delay
      echo "  $url answered HTTP $code; retrying in ${wait}s (attempt $attempt)" >&2
      rm -f "$headers"; sleep "$wait"; delay=$((delay * 2)); [ $delay -gt 60 ] && delay=60
      continue ;;
  esac
  rm -f "$headers"; break
done
if [ "$mode" = status ]; then echo "$code"; rm -f "$out"; exit 0; fi
cat "$out"; rm -f "$out"
[ "$code" = 200 ]
