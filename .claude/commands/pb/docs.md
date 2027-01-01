---
name: pb:docs
description: "Invoke when documentation needs writing or updating (spec, testing manual, how-it-works, roadmap, user guide) outside of planning a feature. Writes or updates the relevant files in docs/, and queues tickets in todo/ if the doc changes imply code or test changes. Keywords: docs, documentation, write docs, update docs, how-it-works, user guide, roadmap, README, document, keep docs current."
---

# pb:docs

Write or update documentation. Use this for documentation work that is not the design of a new feature (that is planning: `plan:create` then `pb:plan:break`).

## Output style

Follow the project's [output format](../../../docs/output-format.md) (load it once per session if it is not already in your context). Specific to docs:

- Report what changed: files updated, tickets queued. One line each.

## Steps

1. Ask the developer what documentation needs writing or updating.
2. Write or update the relevant files in `project/docs/` (spec, testing manual, how-it-works, or roadmap as appropriate).
3. If the doc changes imply code or test changes, first settle every decision those tickets need, because `pb:next` and `pb:review` never ask for one (see [Decisions](../../../docs/process.md#decisions)): ask the developer about every choice still open and write the answers into the tickets. Then ask once per batch where new tickets should land (no default):
   ```
   Where should this ticket go?
   1. todo, ready for pb:next to pick up
   2. backlog, captured for later; pull to todo when ready
   ```
   Accept `1`/`2`, or `todo`/`backlog`. Also ask once per batch which platforms the tickets can run on (`linux`, `darwin`, `win32`, comma-separated; default `any`), and write a `**Platforms:**` line in each ticket's `index.md` unless the answer is `any`. Create tickets in `state/tickets/<queue>/<id>/`. When you create more than one, set each ticket's `**Depends on:**` field to capture the dependencies between them so they implement in the right order. Add a dependency only when the ticket cannot be built or tested without something the other ticket creates, renames, moves or restructures. Changing the same code is never a reason: tickets run in parallel and merge conflicts are resolved on the merge train. Where possible, number them in execution order so a dependent ticket gets a higher number than the tickets it depends on. Commit each new ticket: `bun ../scripts/commit-state.ts "add <id>" tickets/<queue>/<id>` (from `state/`). (The doc files themselves live in the project repo, not the state repo.)

## Example

```
Developer: The how-it-works doc still describes the old single-process design.

Updated project/docs/how-it-works.md to describe the worker-pool architecture.
The doc now references a `MAX_WORKERS` setting that the code does not read yet,
so I queued todo/infra-5 to wire that config through.
```

## Next

Recommend the developer run:
- `pb:next`: if tickets were queued to `todo/`.
- `pb:promote`: if tickets went to `backlog/`.
- None: if only documentation changed.
