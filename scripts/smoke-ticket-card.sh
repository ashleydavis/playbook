#!/usr/bin/env bash
# Smoke test for scripts/ticket-card.ts driven through its CLI.
#
# Builds a throwaway tickets/ fixture in a temp dir with one human-review ticket
# (detail.md, an evidence pass with results, and screenshots), runs the real CLI,
# and checks the rendered card carries the title, evidence pass, test results,
# screenshots, and the inspect menu, with and without a video, plus the
# missing-id error path. Cleans up and prints PASS or FAIL.

set -u

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
CARD="$SCRIPT_DIR/ticket-card.ts"

FIXTURE="$(mktemp -d "${TMPDIR:-/tmp}/smoke-ticket-card.XXXXXX")"

failures=0
fail() {
    echo "  FAIL: $1"
    failures=$((failures + 1))
}

cleanup() {
    rm -rf "$FIXTURE"
}
trap cleanup EXIT

TDIR="$FIXTURE/tickets/human-review/a-1"
mkdir -p "$TDIR/evidence/review-1"
mkdir -p "$TDIR/evidence/implementation-1/screenshots"

printf '# a-1: a title\n\n**ID:** a-1\n\nfirst ticket\n' > "$TDIR/index.md"
printf '# a-1: a real title\n\n## Test Plan\nUnit and e2e.\n\n## History\n- made\n' > "$TDIR/detail.md"
printf 'running\nEXIT=0\n' > "$TDIR/evidence/review-1/unit.txt"
printf 'png' > "$TDIR/evidence/implementation-1/screenshots/light.png"
printf 'png' > "$TDIR/evidence/implementation-1/screenshots/dark.png"

run_card() {
    ( cd "$FIXTURE" && bun "$CARD" "$@" )
}

output="$(run_card a-1)"
if [[ $? -ne 0 ]]; then
    fail "ticket-card exited non-zero on a valid ticket"
fi

grep -q 'a-1: a real title' <<<"$output" || fail "title missing in: $output"
grep -q 'Latest evidence pass:' <<<"$output" || fail "evidence pass missing in: $output"
grep -q 'unit: EXIT=0' <<<"$output" || fail "test result missing in: $output"
# The card prints a screenshot count and the directory, not the filenames.
grep -q 'Screenshots: 2' <<<"$output" || fail "screenshot count missing in: $output"
# This fixture has no project worktree, so the card must warn loudly rather than
# stay silent: the code under review cannot be run/launched from anywhere.
grep -q 'WARNING: no worktree found at project/worktrees/a-1' <<<"$output" || fail "missing-worktree warning missing in: $output"
grep -q 'Inspect menu:' <<<"$output" || fail "inspect menu missing in: $output"

# With no video, the video option is struck out with U+0336 after each character
# and the card says why there is none.
STROKE=$'\xcc\xb6'
struck_out=""
label="Show the video"
for (( index = 0; index < ${#label}; index++ )); do
    struck_out+="${label:index:1}$STROKE"
done
grep -qxF "2. $struck_out" <<<"$output" || fail "video option not struck out in: $output"
grep -qxF 'Videos: none. This ticket was built before Playbook recorded videos.' <<<"$output" || fail "built-before reason missing in: $output"

printf 'The ticket changes only a label.\n' > "$TDIR/evidence/implementation-1/no-video.txt"
output="$(run_card a-1)"
grep -qxF 'Videos: none. The ticket changes only a label.' <<<"$output" || fail "recorded reason missing in: $output"
rm "$TDIR/evidence/implementation-1/no-video.txt"

mkdir "$TDIR/evidence/implementation-1/videos"
printf 'mp4' > "$TDIR/evidence/implementation-1/videos/drag-divider.mp4"
output="$(run_card a-1)"
grep -q '^Videos: 1 (in .*/implementation-1/videos)$' <<<"$output" || fail "video count missing in: $output"
grep -qx '2. Show the video' <<<"$output" || fail "video option missing in: $output"

# The changed files are the ticket's own, compared with the branch the main
# checkout has checked out. Here that is `work`, which is one commit ahead of
# `main`, so comparing with `main` would count work.txt too.
PROJECT="$FIXTURE/project"
project_git() {
    git -C "$PROJECT" -c user.name=smoke -c user.email=smoke@example.com "$@" > /dev/null
}
commit_file() {
    echo "$1" > "$PROJECT/$1"
    project_git add "$1"
    project_git commit -m "Add $1"
}
mkdir -p "$PROJECT"
project_git init -b main
commit_file base.txt
project_git checkout -b work
commit_file work.txt
project_git checkout -b worktrees/a-1
commit_file ticket.txt
project_git checkout work
mkdir -p "$FIXTURE/state"
mv "$FIXTURE/tickets" "$FIXTURE/state/tickets"
output="$(cd "$FIXTURE/state" && bun "$CARD" a-1)"
grep -q 'Changed files: 1 (1 code, 0 docs)' <<<"$output" || fail "changed files not compared with the checked-out branch in: $output"

# Error path: a missing id must exit non-zero.
if ( cd "$FIXTURE/state" && bun "$CARD" ) > /dev/null 2>&1; then
    fail "ticket-card should have exited non-zero with no id"
fi

if [[ "$failures" -eq 0 ]]; then
    echo "PASS"
    exit 0
else
    echo "FAIL ($failures check(s) failed)"
    exit 1
fi
