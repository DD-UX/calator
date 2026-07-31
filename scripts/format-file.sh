#!/usr/bin/env bash
#
# format-file.sh — the PostToolUse hook. Runs Prettier on the one file an agent
# just touched, so sorted imports and sorted Tailwind classes are never a human's
# problem and never a diff in someone's review.
#
# Reads the Claude Code hook payload on stdin and formats `tool_input.file_path`.
#
# Two deliberate omissions:
#
#  * ESLint does NOT run here. Flat-config startup is ~1s per invocation; paying
#    that on every Edit is a real throughput tax for a check that the Stop hook
#    and `pnpm validate` already run, cached, over everything.
#
#  * This ALWAYS exits 0. A formatter that can block a turn is a formatter that
#    can strand an agent mid-edit on a file Prettier has no parser for. The gate
#    catches formatting; this is only here to save it the trip.

set -uo pipefail

REPO_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$REPO_ROOT" || exit 0

[[ -t 0 ]] && exit 0

PAYLOAD="$(cat)"
[[ -z "$PAYLOAD" ]] && exit 0

FILE="$(
  printf '%s' "$PAYLOAD" |
    node -e 'let s="";process.stdin.on("data",d=>s+=d).on("end",()=>{try{process.stdout.write(JSON.parse(s)?.tool_input?.file_path??"")}catch{}})' \
      2>/dev/null
)"

[[ -z "$FILE" || ! -f "$FILE" ]] && exit 0

# --ignore-unknown: agents write .sh, .sql and .toml too, and Prettier having no
# parser for a file is not an error worth reporting.
pnpm exec prettier --write --cache --ignore-unknown --log-level warn "$FILE" >/dev/null 2>&1

exit 0
