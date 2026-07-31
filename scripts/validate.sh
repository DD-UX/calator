#!/usr/bin/env bash
#
# validate.sh — the gate every agent runs before declaring done.
#
#   ./scripts/validate.sh                      full repo gate  (= pnpm validate)
#   ./scripts/validate.sh --scope packages/ui  same gate, one workspace
#   ./scripts/validate.sh --hook               FAST path, as a Claude Code Stop hook
#
# Design notes worth knowing before you edit this file:
#
#  * It COLLECTS failures instead of stopping at the first one. A gate that dies on
#    step one makes you run it four times to learn four things; this runs everything
#    and reports once. Hence `set -uo pipefail` WITHOUT `-e`.
#
#  * `--scope` is what makes parallel subagents possible. A subagent that owns
#    `packages/ui` must be able to go green while `apps/web` is mid-build, so its
#    gate must not look at `apps/web` at all.
#
#  * `--hook` exits 2 rather than 1. Claude Code treats exit 2 as "block this turn
#    and feed stderr back to the model"; any other non-zero is just a failed command
#    the model is free to ignore.
#
#  * `--hook` is deliberately NOT the full gate. Verification earns its keep at
#    boundaries — before a commit, at a track join, at the round's final gate —
#    not once per assistant turn. A turn ends many times inside one unit of work,
#    so a full gate on `Stop` re-proves the same green over and over and taxes
#    every heartbeat for it. The hook therefore checks only what the turn could
#    plausibly have broken:
#      - Prettier over the files changed since HEAD (uncommitted work included),
#      - typecheck + lint over the packages those files live in AND their
#        dependents (`--filter=...[HEAD]` — a change in `schemas` must still be
#        allowed to break `web`).
#    Unit tests are NOT in the hook: they belong to commits and gates, where a
#    red suite means something. `pnpm validate` and `--scope` are unchanged and
#    remain the real gates.

set -uo pipefail

REPO_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$REPO_ROOT"

# ---------------------------------------------------------------------------
# Arguments
# ---------------------------------------------------------------------------

MODE="full"
SCOPE=""

while [[ $# -gt 0 ]]; do
  case "$1" in
    --hook)
      MODE="hook"
      shift
      ;;
    --scope)
      SCOPE="${2:-}"
      if [[ -z "$SCOPE" ]]; then
        echo "validate.sh: --scope needs a workspace directory (e.g. --scope packages/ui)" >&2
        exit 1
      fi
      SCOPE="${SCOPE%/}"
      if [[ ! -f "$SCOPE/package.json" ]]; then
        echo "validate.sh: '$SCOPE' is not a workspace (no package.json there)" >&2
        exit 1
      fi
      shift 2
      ;;
    -h | --help)
      # Print the header block verbatim, stopping at the first non-comment line —
      # a hardcoded line range silently truncates the help every time the header
      # grows, which is exactly how help text starts lying.
      awk 'NR > 1 { if (/^#/) { sub(/^# ?/, ""); print; next } exit }' "${BASH_SOURCE[0]}"
      exit 0
      ;;
    *)
      echo "validate.sh: unknown argument '$1'" >&2
      exit 1
      ;;
  esac
done

# ---------------------------------------------------------------------------
# Stop-hook loop guard
#
# When a Stop hook blocks, Claude works on the failure and stops again — firing
# this hook a second time. `stop_hook_active` is true on that re-entry. Without
# this guard a permanently-red tree becomes an infinite loop.
# ---------------------------------------------------------------------------

if [[ "$MODE" == "hook" ]]; then
  PAYLOAD=""
  if [[ ! -t 0 ]]; then
    PAYLOAD="$(cat)"
  fi

  if [[ -n "$PAYLOAD" ]]; then
    ACTIVE="$(
      printf '%s' "$PAYLOAD" |
        node -e 'let s="";process.stdin.on("data",d=>s+=d).on("end",()=>{try{process.stdout.write(JSON.parse(s).stop_hook_active?"1":"0")}catch{process.stdout.write("0")}})' \
          2>/dev/null
    )"
    if [[ "$ACTIVE" == "1" ]]; then
      exit 0
    fi
  fi
fi

# ---------------------------------------------------------------------------
# Step runner
# ---------------------------------------------------------------------------

FAILED_STEPS=()
declare -a FAILED_OUTPUT=()

if [[ -t 1 ]]; then
  C_DIM=$'\033[2m'
  C_RED=$'\033[31m'
  C_GREEN=$'\033[32m'
  C_BOLD=$'\033[1m'
  C_OFF=$'\033[0m'
else
  C_DIM="" C_RED="" C_GREEN="" C_BOLD="" C_OFF=""
fi

# run <label> <command...>
run() {
  local label="$1"
  shift

  local output status
  output="$("$@" 2>&1)"
  status=$?

  if [[ $status -eq 0 ]]; then
    printf '%s  ✓ %s%s\n' "$C_GREEN" "$label" "$C_OFF"
  else
    printf '%s  ✗ %s%s\n' "$C_RED" "$label" "$C_OFF"
    FAILED_STEPS+=("$label")
    FAILED_OUTPUT+=("$output")
  fi
}

# ---------------------------------------------------------------------------
# The gate
#
# Prettier takes paths (it is config-file agnostic and cheap to point at a
# subtree). typecheck / lint / test go through turbo `--filter` instead of
# paths: ESLint flat configs live per workspace, so a root `eslint <path>` run
# would resolve the wrong config layer — and routing through turbo buys the
# per-workspace cache for free. Caches stay ON everywhere; a gate you avoid
# running because it's slow protects nothing.
# ---------------------------------------------------------------------------

if [[ "$MODE" == "hook" ]]; then
  # ---------------------------------------------------------------------------
  # Fast path: only what this turn could have broken.
  #
  # `[HEAD]` (not `HEAD^1`) diffs the WORKING TREE against the last commit, so
  # uncommitted edits — the only kind a turn produces — are what gets selected.
  # The `...` prefix pulls in dependents, so editing `packages/schemas` still
  # typechecks `apps/web` against it.
  #
  # Prettier gets an explicit file list rather than a directory: `--cache` makes
  # a whole-repo check cheap on the second run, but the FIRST run in a session
  # is not cheap, and a Stop hook must never be the slow thing in the loop.
  # `--ignore-unknown` keeps binary/asset/lockfile changes from failing a run
  # over a file Prettier was never going to format.
  # ---------------------------------------------------------------------------
  printf '%s▸ validate — hook (fast: changed files + affected packages)%s\n' "$C_BOLD" "$C_OFF"

  CHANGED_FILES=()
  while IFS= read -r file; do
    [[ -n "$file" && -f "$file" ]] && CHANGED_FILES+=("$file")
  done < <(
    {
      git diff --name-only HEAD
      git ls-files --others --exclude-standard
    } 2>/dev/null | sort -u
  )

  if [[ ${#CHANGED_FILES[@]} -eq 0 ]]; then
    printf '%s  · nothing changed since HEAD%s\n' "$C_DIM" "$C_OFF"
  else
    run "format" pnpm exec prettier --check --cache --ignore-unknown "${CHANGED_FILES[@]}"
  fi

  run "typecheck" pnpm exec turbo run typecheck --filter='...[HEAD]' --output-logs=errors-only
  run "lint" pnpm exec turbo run lint --filter='...[HEAD]' --output-logs=errors-only
else
  if [[ -n "$SCOPE" ]]; then
    printf '%s▸ validate — scope: %s%s\n' "$C_BOLD" "$SCOPE" "$C_OFF"
    PRETTIER_TARGET="$SCOPE"
    TURBO_FILTER=("--filter=./$SCOPE")
  else
    printf '%s▸ validate — full repo%s\n' "$C_BOLD" "$C_OFF"
    PRETTIER_TARGET="."
    TURBO_FILTER=()
  fi

  # `${arr[@]+"${arr[@]}"}` — the empty-array-safe expansion. macOS ships bash 3.2,
  # where a bare `"${arr[@]}"` on an empty array trips `set -u`.
  FILTER=("${TURBO_FILTER[@]+"${TURBO_FILTER[@]}"}")

  run "format" pnpm exec prettier --check --cache "$PRETTIER_TARGET"
  run "typecheck" pnpm exec turbo run typecheck "${FILTER[@]+"${FILTER[@]}"}"
  run "lint" pnpm exec turbo run lint "${FILTER[@]+"${FILTER[@]}"}"
  run "test" pnpm exec turbo run test "${FILTER[@]+"${FILTER[@]}"}"
fi

# ---------------------------------------------------------------------------
# Report
# ---------------------------------------------------------------------------

if [[ ${#FAILED_STEPS[@]} -eq 0 ]]; then
  printf '%s✓ validate passed%s\n' "$C_GREEN" "$C_OFF"
  exit 0
fi

# Everything below goes to stderr: in --hook mode stderr is what Claude reads.
{
  echo
  echo "──────────────────────────────────────────────────────────────"
  if [[ "$MODE" == "hook" ]]; then
    echo "validate FAILED (hook, changed packages): ${FAILED_STEPS[*]}"
  elif [[ -n "$SCOPE" ]]; then
    echo "validate FAILED (scope: $SCOPE): ${FAILED_STEPS[*]}"
  else
    echo "validate FAILED: ${FAILED_STEPS[*]}"
  fi
  echo "──────────────────────────────────────────────────────────────"

  for i in "${!FAILED_STEPS[@]}"; do
    echo
    echo "### ${FAILED_STEPS[$i]}"
    echo "${FAILED_OUTPUT[$i]}"
  done

  echo
  echo "Fix these, then re-run:"
  if [[ "$MODE" == "hook" ]]; then
    echo "  ./scripts/validate.sh --hook </dev/null"
  elif [[ -n "$SCOPE" ]]; then
    echo "  ./scripts/validate.sh --scope $SCOPE"
  else
    echo "  pnpm validate"
  fi
  echo "('pnpm format' fixes formatting; 'pnpm lint:fix' fixes autofixable lint.)"
} >&2

if [[ "$MODE" == "hook" ]]; then
  exit 2
fi

exit 1
