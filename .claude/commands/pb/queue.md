---
name: pb:queue
description: "Invoke to show every ticket in one queue, one line per ticket: its one-line description and what it depends on, with no display cap. Use for the full contents of issues, todo, backlog, in-progress, human-review, merge-queue or done. Keywords: queue, list queue, show queue, all tickets, queue contents, full list, tickets in a queue, what is in a queue, ls queue."
---

# pb:queue

Show every ticket in one queue. The queue name is the argument: `$ARGUMENTS`.

If no queue name is given, print the heading `Which queue?`, then a numbered menu with each queue name in backticks, one queue per line, and wait for the developer's pick:

1. `todo`
2. `backlog`
3. `in-progress`
4. `human-review`
5. `merge-queue`
6. `done`
7. `issues`

A reply with a number or a queue name selects that queue; then carry on with the steps below.

Older state repos may hold an `aborted/` or `conflicts/` directory. Pass either name directly to list it.

## Output style

Follow the project's [output format](../../../docs/output-format.md) (load it once per session if it is not already in your context). Specific to queue:

- One line per ticket, in the order the report gives.
- No summary, no recommendation, no commentary.

## Steps

1. Run `(cd state && bun ../scripts/queue-tickets.ts $ARGUMENTS)`. It prints JSON: `{ queue, count, tickets: [{ id, description, dependsOn, priority }] }`. A ticket in `issues` also has `approval`.
2. Print `<queue> (<count>)` on its own line.
3. If `count` is 0, print `<queue> is empty.` and stop.
4. Print each ticket as a numbered item in the report order. On the numbered line put the ticket ID in backticks. Under it, print two nested bullets: the description, then `Depends on:` with every dependency ID in backticks. When `dependsOn` is empty, write `Depends on: none`. For `issues`, add a third bullet: `Waiting for your approval` for `pending`, `Approved` for `approved` or `Being revised` for `revise`. Print the description as the report gives it. Put a blank line after each ticket.
5. If the script reports an unknown queue, print its error and stop.

## Example

```
todo (2)

1. `search-3`
   - Adds result ranking
   - Depends on: `search-1`

2. `search-4`
   - Paginates results
   - Depends on: none
```
