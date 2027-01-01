# Tickets

This directory holds the project's ticket queues. Each queue is a directory, and each ticket is a directory named by its ID sitting directly under a queue:

```
todo/
  user-auth-1/        # Named by the ticket's ID
    index.md          # The ticket itself
    evidence/         # Captured proof (optional, added once proof exists)
```

The queues are flat: ticket directories sit directly under the queue with no nested hierarchy. The whole ticket directory moves between queues as a unit, so the ticket and its proof always travel together and land self-contained in `done/<id>/`.

## Queues

- `issues/`: Bugs with a working repro case. `pb:next` works the approved ones before `todo/`, and the rest wait for `pb:issue:review`.
- `todo/`: Pending tickets ready for `pb:next` to pick up.
- `backlog/`: Captured work not yet a contender for implementation. `pb:next` never reads this queue; promote tickets to `todo/` via `pb:promote` or `move.ts` when ready.
- `in-progress/`: Tickets currently being implemented (dev, test, rules check, commit).
- `human-review/`: Tickets awaiting developer review.
- `merge-queue/`: Approved tickets waiting to merge.
- `done/`: Completed tickets (immutable history).

Two side pens sit outside the pipeline, and a human moves tickets out of each:

- `backlog/`: Work captured for later. Not picked by `pb:next` until promoted to `todo/`.
- `aborted/`: Issues the developer rejected, kept so the same bug is not filed again (terminal, immutable history).

## Upgrading

If your state repo was bootstrapped before `backlog/` existed, create `state/tickets/backlog/` (with a `.gitkeep` if empty) and commit via `commit-state.ts`. Existing tickets need no `**Priority:**` line; they default to `100`.

An older state repo may still have a `conflicts/` directory. The process no longer uses it (merge conflicts are resolved on the merge train), and it can stay empty.

## ID rule

A ticket's ID is declared in the `**ID:**` field inside its `index.md`; the directory name mirrors it by convention, but the field is the source of truth. Because the directory name mirrors the ID, listing a queue enumerates the IDs of every ticket in that queue without opening any file.
