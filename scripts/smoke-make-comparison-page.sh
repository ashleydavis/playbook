#!/usr/bin/env bash
# Smoke test for scripts/make-comparison-page.ts driven through its CLI.
#
# Builds a throwaway evidence pass, makes its comparison page from the real
# templates and checks the files, their links and the error cases, then cleans
# up and prints PASS or FAIL.

set -u

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
MAKE_PAGE="$SCRIPT_DIR/make-comparison-page.ts"

FIXTURE="$(mktemp -d "${TMPDIR:-/tmp}/smoke-make-comparison-page.XXXXXX")"
PASS_DIR="tickets/human-review/search-1/evidence/implementation-1"

failures=0
fail() {
    echo "  FAIL: $1"
    failures=$((failures + 1))
}

cleanup() {
    rm -rf "$FIXTURE"
}
trap cleanup EXIT

run() {
    ( cd "$FIXTURE" && bun "$MAKE_PAGE" "$@" )
}

# Fixture: one full pair, and one view the ticket added.
mkdir -p "$FIXTURE/$PASS_DIR/screenshots" "$FIXTURE/$PASS_DIR/comparison"
for name in before-home-dark after-home-dark after-new-dark; do
    touch "$FIXTURE/$PASS_DIR/screenshots/$name.png"
done
touch "$FIXTURE/$PASS_DIR/comparison/stale.html"

# No summary: exits non-zero and leaves the old pages in place.
if run "$PASS_DIR" > /dev/null 2>&1; then
    fail "a pass with no comparison-summary.json should exit non-zero"
fi
[[ -f "$FIXTURE/$PASS_DIR/comparison/stale.html" ]] || fail "a failed run removed the old pages"

cat > "$FIXTURE/$PASS_DIR/comparison-summary.json" <<'JSON'
{
    "purpose": "Search was slow.",
    "rejections": [],
    "lookFor": [{ "what": "Home", "check": "Has a search box.", "pairs": ["home-dark"] }]
}
JSON

out="$(run "$PASS_DIR")" || fail "making the page should exit 0"
expected="$PASS_DIR/comparison/index.html
Pairs: 2
No before screenshot: after-new-dark.png"
[[ "$out" == "$expected" ]] || fail "unexpected output: '$out'"

PAGES="$FIXTURE/$PASS_DIR/comparison"
files="$(cd "$PAGES" && LC_ALL=C ls | tr '\n' ' ')"
[[ "$files" == "after-home-dark.html after-new-dark.html before-home-dark.html home-dark.html index.html new-dark.html viewer.css viewer.js " ]] \
    || fail "unexpected files: $files"

# The ticket ID comes from the path.
grep -q "<title>search-1: home-dark</title>" "$PAGES/home-dark.html" || fail "the title lacks the ticket ID"

# Every link and image path leads to a file that exists.
while read -r link; do
    [[ -f "$PAGES/$link" ]] || fail "broken link: $link"
done < <(grep -ohE '(href|src)="[^"]+"' "$PAGES"/*.html | sed -E 's/^[a-z]+="//; s/"$//' | sort -u)

# No placeholder is left in a page.
if grep -q '{{' "$PAGES"/*.html; then
    fail "a page still has a placeholder"
fi

# Annotations: the switch and the highlight are on the annotated pair only. The
# PNG is a 1x1 image, because the script reads its real size.
[[ "$(grep -l 'annotated-switch"' "$PAGES"/*.html | wc -l)" -eq 0 ]] || fail "a page without annotations has the switch"
base64 -d > "$FIXTURE/$PASS_DIR/screenshots/after-home-dark.png" <<< "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg=="
cat > "$FIXTURE/$PASS_DIR/comparison-summary.json" <<'JSON'
{
    "purpose": "Search was slow.",
    "rejections": [],
    "lookFor": [{ "what": "Home", "check": "Has a search box.", "pairs": ["home-dark"] }],
    "annotations": { "home-dark": [{ "label": "Search box", "x": 0, "y": 0, "width": 1, "height": 1 }] }
}
JSON
run "$PASS_DIR" > /dev/null || fail "making the page with annotations should exit 0"
annotated="$(cd "$PAGES" && LC_ALL=C grep -l 'Search box</span>' *.html | tr '\n' ' ')"
[[ "$annotated" == "after-home-dark.html home-dark.html " ]] || fail "unexpected annotated pages: $annotated"

# A badly named screenshot exits non-zero.
touch "$FIXTURE/$PASS_DIR/screenshots/home.png"
if run "$PASS_DIR" > /dev/null 2>&1; then
    fail "a screenshot without before- or after- should exit non-zero"
fi

# Usage error: no arguments exits non-zero.
if run > /dev/null 2>&1; then
    fail "no arguments should exit non-zero"
fi

if [[ "$failures" -eq 0 ]]; then
    echo "PASS"
    exit 0
fi
echo "FAIL ($failures)"
exit 1
