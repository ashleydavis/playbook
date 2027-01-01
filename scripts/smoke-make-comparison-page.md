# smoke-make-comparison-page.sh

Smoke test for `make-comparison-page.ts`, driven through its CLI. It builds a throwaway evidence pass, makes the comparison page from the real templates, and checks the files written, that every link leads to a file, that annotations show on the right pages, and the errors for a missing summary, a badly named screenshot and a missing argument.

## Usage

Run it on its own from the `scripts/` directory:

```bash
./smoke-make-comparison-page.sh
```

`bun run smoke` runs it with the other smoke tests. It takes no arguments, prints `PASS` or `FAIL`, and exits non-zero when a check fails.
