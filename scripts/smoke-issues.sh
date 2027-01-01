#!/usr/bin/env bash
#
# Smoke test for the issues queue, driven through the real CLIs: an issue waits
# for approval, is listed for review, is approved, is reported before todo/ and is
# admitted. Builds a throwaway state repo and project repo, then prints PASS or FAIL.
#

set -u

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ROOT="$(mktemp -d "${TMPDIR:-/tmp}/smoke-issues.XXXXXX")"
STATE="$ROOT/state"
CONFIG="$ROOT/config.md"
printf '| Max parallel jobs | 5 | test |\n' > "$CONFIG"

failures=0
fail() {
    echo "  FAIL: $1"
    failures=$((failures + 1))
}

cleanup() {
    rm -rf "$ROOT"
}
trap cleanup EXIT

run() {
    local script="$1"
    shift
    ( cd "$STATE" && PB_CONFIG="$CONFIG" bun "$SCRIPT_DIR/$script" "$@" )
}

mkdir -p "$STATE/tickets/issues/bug-1" "$STATE/tickets/todo/feat-1"
printf '# bug-1\n\n**ID:** bug-1\n**Type:** Fix\n**Approval:** pending\n\nA bug.\n' > "$STATE/tickets/issues/bug-1/index.md"
printf '# feat-1\n\n**ID:** feat-1\n\nA feature.\n' > "$STATE/tickets/todo/feat-1/index.md"
for repo in state project; do
    mkdir -p "$ROOT/$repo"
    printf 'worktrees/\n.pb-issue-review-snapshot.json\n' > "$ROOT/$repo/.gitignore"
    git -C "$ROOT" init -q "$repo"
    git -C "$ROOT/$repo" config user.email smoke@test
    git -C "$ROOT/$repo" config user.name smoke
    git -C "$ROOT/$repo" add -A
    git -C "$ROOT/$repo" commit -qm base
done

[[ "$(run next-tickets.ts)" == *'"issues":[],"todo":["feat-1"]'* ]] || fail "a pending issue was reported as work"
run setup-ticket.ts bug-1 > /dev/null 2>&1 && fail "a pending issue was admitted"

run start-review.ts --queue issues > /dev/null || fail "start-review failed on issues"
menu="$(run format-ticket-selection.ts --mode pick-one-loop --queue issues --prompt 'Which?')"
[[ "$menu" == *'[ ] 1. bug-1, A bug.'* ]] || fail "the pending issue is missing from the review list: $menu"
run set-approval.ts bug-1 approved > /dev/null || fail "set-approval failed"
[[ "$(git -C "$STATE" log -1 --format=%s)" == "set approval bug-1 -> approved" ]] || fail "the approval was not committed"
menu="$(run format-ticket-selection.ts --mode pick-one-loop --queue issues --mark bug-1 --outcome approved --prompt 'Which?')"
[[ "$menu" == *'[x] 1. bug-1, A bug. (approved)'* ]] || fail "the approved issue is not ticked: $menu"
[[ "$(run start-review.ts --queue issues)" == "No tickets in Issues." ]] || fail "an approved issue is still up for review"

[[ "$(run next-tickets.ts)" == *'"issues":["bug-1"],"todo":["feat-1"]'* ]] || fail "an approved issue is not reported as work"
run setup-ticket.ts bug-1 > /dev/null || fail "an approved issue was not admitted"
[[ -d "$STATE/tickets/in-progress/bug-1" ]] || fail "the admitted issue is not in in-progress/"
[[ -z "$(git -C "$STATE" status --porcelain)" ]] || fail "the admission was not committed in full"

if [[ "$failures" -eq 0 ]]; then
    echo "PASS"
    exit 0
else
    echo "FAIL ($failures check(s) failed)"
    exit 1
fi
