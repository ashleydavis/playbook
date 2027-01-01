#!/usr/bin/env bash
# Smoke test for scripts/next-tickets.ts driven through its CLI.
#
# Builds a throwaway tickets/ fixture in a temp dir, runs the real CLI, and
# checks the JSON output and the error path, then cleans up and prints
# PASS or FAIL.

set -u

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
NEXT="$SCRIPT_DIR/next-tickets.ts"

FIXTURE="$(mktemp -d "${TMPDIR:-/tmp}/smoke-next-tickets.XXXXXX")"

# The CLI reads the Max parallel jobs setting from the Playbook's config.md.
# Point it at a fixture so this test runs with a known limit.
CONFIG="$FIXTURE/config.md"
printf '| Setting | Value |\n| --- | --- |\n| Max parallel jobs | 2 | test |\n' > "$CONFIG"

failures=0
fail() {
    echo "  FAIL: $1"
    failures=$((failures + 1))
}

cleanup() {
    rm -rf "$FIXTURE"
}
trap cleanup EXIT

# Write a ticket directory: queue, id, optional "Depends on" value.
make_ticket() {
    local queue="$1" id="$2" deps="${3:-}"
    mkdir -p "$FIXTURE/tickets/$queue/$id"
    {
        printf '# %s\n\n**ID:** %s\n' "$id" "$id"
        [[ -n "$deps" ]] && printf '**Depends on:** %s\n' "$deps"
    } > "$FIXTURE/tickets/$queue/$id/index.md"
}

# Build a fixture spanning all reported queues, plus done/ for dependencies.
#   conflicts: infra-9 (a leftover from an old state repo; not reported or read)
#   merge-queue: auth-5
#   done: auth-0 (a merged dependency; done/ is read, not reported)
#   todo: auth-1 (ready), auth-2 (dep auth-1 only in todo -> blocked), auth-3 (dep
#         auth-0 in done/ -> ready), search-1 (ready); only auth-1 is admitted
#         because infra-2 in-progress fills one of the two in-flight slots
#   in-progress: infra-2
make_ticket merge-queue auth-5
make_ticket done auth-0
make_ticket todo auth-1
make_ticket todo auth-2 auth-1
make_ticket todo auth-3 auth-0
make_ticket todo search-1
make_ticket in-progress infra-2
make_ticket conflicts infra-9

# Run the CLI with the fixture as the current working directory.
run_next() {
    ( cd "$FIXTURE" && PB_CONFIG="$CONFIG" bun "$NEXT" "$@" )
}

# Happy path: the full per-queue report.
output="$(run_next)"
if [[ $? -ne 0 ]]; then
    fail "next-tickets exited non-zero on a valid tickets/"
fi
expected='{"merge-queue":["auth-5"],"issues-to-revise":[],"issues":[],"todo":["auth-1"],"in-progress":["infra-2"]}'
if [[ "$output" != "$expected" ]]; then
    fail "expected $expected, got $output"
fi

# Empty queues yield empty arrays for every key.
EMPTY="$(mktemp -d "${TMPDIR:-/tmp}/smoke-next-empty.XXXXXX")"
mkdir -p "$EMPTY/tickets"
empty_out="$( cd "$EMPTY" && PB_CONFIG="$CONFIG" bun "$NEXT" )"
empty_expected='{"merge-queue":[],"issues-to-revise":[],"issues":[],"todo":[],"in-progress":[]}'
if [[ "$empty_out" != "$empty_expected" ]]; then
    fail "expected $empty_expected for empty queues, got $empty_out"
fi
rm -rf "$EMPTY"

# Error path: no tickets/ must exit non-zero.
NOWORK="$(mktemp -d "${TMPDIR:-/tmp}/smoke-next-nowork.XXXXXX")"
if ( cd "$NOWORK" && bun "$NEXT" ) > /dev/null 2>&1; then
    fail "next-tickets should have exited non-zero with no tickets/"
fi
rm -rf "$NOWORK"

if [[ "$failures" -eq 0 ]]; then
    echo "PASS"
    exit 0
else
    echo "FAIL ($failures check(s) failed)"
    exit 1
fi
