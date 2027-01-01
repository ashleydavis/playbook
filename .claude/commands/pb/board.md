---
name: pb:board
description: "Invoke for a quick, bare listing of every ticket queue and what sits in each, without the narrative or recommendation that pb:status gives. Lists the IDs (and one-line descriptions) in todo, backlog, in-progress, human-review, merge-queue and done, highest priority first. Use when you just want to see the board. Keywords: board, list queues, ls queues, show the board, queue contents, what's in the queue, list tickets, kanban, quick list, where are the tickets."
---

# pb:board

A quick read of the board: which ticket sits in which queue, right now. Lighter than `pb:status`, which summarises the live queues and recommends a next skill. `pb:board` just lists the queues.

Use it when you only want to see where tickets are. For "what should I do next?", use `pb:status`.

## Output style

Follow the project's [output format](../../../docs/output-format.md) (load it once per session if it is not already in your context). Specific to the board:

- Print the board only: queue name in backticks + count, one list item per ticket.
- No summary, no recommendation.

## Steps

1. From the state repo, run the board script: `(cd state && bun ../scripts/board-tickets.ts)`. It prints JSON keyed by queue, in board order (`issues`, `todo`, `backlog`, `in-progress`, `human-review`, `merge-queue`, then `done`). Aborted tickets are a dead end and are deliberately left off the board. Do not list the queues by hand; do not read `detail.md`.
2. Each queue value is `{ count, truncated, tickets: [{ id, description, dependsOn, priority }] }`. A ticket in `issues` also has `approval`. `count` is the true total; `tickets` is capped at 5 for display; `truncated` is true when the queue holds more than 5. The report already orders every queue by priority then ID, highest priority first, with each ticket placed after its dependencies in the same queue, so print the tickets in that order. Each `description` is already shortened to one short line (it ends in `…` when cut), so print it as-is.
3. Print the board grouped by queue, with each queue name in backticks and the `count` beside it. Per ticket: a list item with the ticket ID in backticks as `` `<id>` [Pn] `` (priority at the end of the ID, not as a prefix), then two nested bullets: the description, then `Depends on:` with each dependency ID in backticks, or `Depends on: none` when `dependsOn` is empty. Under `issues`, add a third bullet: `Waiting for your approval` for `pending`, `Approved` for `approved` or `Being revised` for `revise`. Put a blank line after each ticket, and a blank line after the end of each queue. Show empty queues as empty. When `truncated` is true, add a `...` line after that queue's tickets to show there are more than displayed.
4. Do not summarise, recommend a next skill, or flag what needs the developer: that is `pb:status`.

## Example

```
`issues` (1)
  - `search-5` [P100]
    - search box loses focus after a result is opened
    - Depends on: none
    - Waiting for your approval

`todo` (2)
  - `search-3` [P100]
    - add result ranking
    - Depends on: `search-1`

  - `search-4` [P50]
    - paginate results
    - Depends on: `search-3`

`backlog` (1)
  - `infra-2` [P100]
    - upgrade test runner
    - Depends on: none

`in-progress` (1)
  - `auth-2` [P100]
    - session store
    - Depends on: none

`human-review` (12)
  - `auth-1` [P100]
    - login endpoint
    - Depends on: `auth-0`

  ... (5 of 12 shown)

`merge-queue` (0)

`done` (1)
  - `infra-2` [P100]
    - CI pipeline
    - Depends on: `infra-1`

```
