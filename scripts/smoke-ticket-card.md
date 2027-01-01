# smoke-ticket-card.sh

Smoke test for `ticket-card.ts`, driven through its CLI. It builds a throwaway ticket and project repo, prints the ticket's card and checks its title, evidence pass, test results, screenshot count, missing worktree warning, inspect menu and changed files. It prints the card with a video, with a recorded reason for having no video and with neither, and checks the video option each time. It also checks that a missing ticket ID is an error.

## Usage

Run it on its own from the `scripts/` directory:

```bash
./smoke-ticket-card.sh
```

`bun run smoke` runs it with the other smoke tests. It takes no arguments, prints `PASS` or `FAIL`, and exits non-zero when a check fails.
