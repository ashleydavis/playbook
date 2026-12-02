#!/usr/bin/env bash
# Smoke test for queue-tickets.ts driven through its CLI.
#
# Builds a throwaway tickets/ fixture, runs the real CLI, and checks the JSON
# for one queue, the empty-queue case and the error paths, then cleans up and
# prints PASS or FAIL.

set -u

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
QUEUE="$SCRIPT_DIR/queue-tickets.ts"

FIXTURE="$(mktemp -d "${TMPDIR:-/tmp}/smoke-queue-tickets.XXXXXX")"

failures=0
fail() {
    echo "  FAIL: $1"
    failures=$((failures + 1))
}

cleanup() {
    rm -rf "$FIXTURE"
}
trap cleanup EXIT

# Write a ticket directory: queue, id, description, dependencies, priority.
make_ticket() {
    local queue="$1" id="$2" description="$3" deps="${4:-}" priority="${5:-100}"
    mkdir -p "$FIXTURE/tickets/$queue/$id"
    {
        printf '# %s\n\n**ID:** %s\n' "$id" "$id"
        [[ -n "$deps" ]] && printf '**Depends on:** %s\n' "$deps"
        printf '**Priority:** %s\n\n%s\n' "$priority" "$description"
    } > "$FIXTURE/tickets/$queue/$id/index.md"
}

make_ticket todo b-1 "paginate results" "" 50
make_ticket todo a-1 "add result ranking" "auth-0" 100
mkdir -p "$FIXTURE/tickets/human-review"

# Happy path: every ticket in todo, ordered by priority then ID.
output="$( cd "$FIXTURE" && bun "$QUEUE" todo )"
expected='{"queue":"todo","count":2,"tickets":[{"id":"b-1","description":"paginate results","dependsOn":[],"priority":50},{"id":"a-1","description":"add result ranking","dependsOn":["auth-0"],"priority":100}]}'
if [[ "$output" != "$expected" ]]; then
    fail "expected $expected, got $output"
fi

# An empty queue reports a count of zero and no tickets.
output="$( cd "$FIXTURE" && bun "$QUEUE" human-review )"
expected='{"queue":"human-review","count":0,"tickets":[]}'
if [[ "$output" != "$expected" ]]; then
    fail "expected $expected, got $output"
fi

# An unknown queue must exit non-zero.
if ( cd "$FIXTURE" && bun "$QUEUE" not-a-queue ) > /dev/null 2>&1; then
    fail "queue-tickets should have exited non-zero for an unknown queue"
fi

# A missing queue argument must exit non-zero.
if ( cd "$FIXTURE" && bun "$QUEUE" ) > /dev/null 2>&1; then
    fail "queue-tickets should have exited non-zero with no queue argument"
fi

# A missing tickets/ directory must exit non-zero.
NOWORK="$(mktemp -d "${TMPDIR:-/tmp}/smoke-queue-nowork.XXXXXX")"
if ( cd "$NOWORK" && bun "$QUEUE" todo ) > /dev/null 2>&1; then
    fail "queue-tickets should have exited non-zero with no tickets/"
fi
rm -rf "$NOWORK"

if [[ "$failures" -eq 0 ]]; then
    echo "PASS"
    exit 0
else
    echo "FAIL ($failures check(s) failed)"
    exit 1
fi
