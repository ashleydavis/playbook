# smoke-queue-tickets.sh

Smoke test for `queue-tickets.ts`, driven through its CLI. It builds a throwaway `tickets/` fixture and checks the report for one queue, the empty-queue case, the unknown-queue and missing-argument errors, and a missing `tickets/` directory.

## Usage

Run it on its own from the `scripts/` directory:

```bash
bash smoke-queue-tickets.sh
```

`bun run smoke` runs it with the other smoke tests. It takes no arguments, prints `PASS` or `FAIL`, and exits non-zero when a check fails.
