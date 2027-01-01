# Ticket rules

- Never move ticket directories between queues by hand. Call `bun ../scripts/move.ts <id> <target-queue>` (run from `state/`) so the move keeps the queues consistent.
- Each ticket is a directory named by its ID, containing `index.md` plus an optional `evidence/` subdir. New tickets land in `todo/` or `backlog/` per the developer's choice at creation time; `pb:next` never reads `backlog/`. Bugs found during the work land in `issues/`, as the playbook's `docs/issues.md` says. The directory name must equal the `**ID:**` field declared in `index.md`.
- Tickets in `human-review/` are read-only except for recording the review outcome: a dated entry appended to the ticket's `detail.md` History section, written by `pb:review` when the developer resolves the ticket.
- Tickets in `done/` are immutable history, evidence included. Tickets in `aborted/` (issues the developer rejected, and tickets killed during `pb:review`) are likewise terminal, immutable history.
- Acceptance criteria are always required. A Test Plan is required, but may be `N/A: <reason>` paired with a Manual Verification section for tickets with no testable behaviour (scaffolding, doc-only, dep bumps). Refuse to implement a ticket with no acceptance criteria, or with neither a Test Plan nor a Manual Verification.
