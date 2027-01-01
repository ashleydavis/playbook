---
name: pb:plan:break
description: "Invoke when you have a written plan (in project/docs/plans/new/) and want to turn it into queued tickets. Breaks the plan into dependency-linked tickets in todo/ or backlog/, deriving each ticket's acceptance criteria and test plan from the plan. Use after writing a plan with plan:create. Keywords: break plan, breakdown, plan to tickets, split plan, queue tickets from plan, dependencies, schedule work, decompose plan, break up the plan."
---

# pb:plan:break

Turn a written plan into queued tickets. Input is a finished plan (from `plan:create`, living in `project/docs/plans/new/`); output is dependency-linked tickets in `todo/` or `backlog/`. This is decomposition, not design: the plan already decides what to build, and the plan's own steps drive the spec and testing-manual updates when each ticket is implemented.

## Output style

Follow the project's [output format](../../../../docs/output-format.md) (load it once per session if it is not already in your context). Specific to break:

- Show the proposed ticket list (IDs, types, one-liners, dependencies) for sign-off before writing any ticket directories.
- When done, report the tickets queued, the queue they landed in, and their dependencies in a few lines.

## Steps

1. Pick the plan. Use the plan in the conversation; otherwise list the most recent files in `project/docs/plans/new/` and ask which to break up.
2. Derive the feature prefix from the plan (its target spec dir, e.g. `resource-utilization`). Work not tied to a feature uses a `misc`/`infra` prefix. **Allocate IDs with the tooling, never by hand:** run `bun ../scripts/next-id.ts <prefix>` (from `state/`) to get the next free `{prefix}-{n}`. It scans **every** queue including `done/`, so a feature whose earlier tickets already landed in `done/` keeps counting up instead of restarting at 1 and colliding with a retired ticket. For a batch that adds several tickets under one prefix, take the starting number from `next-id.ts` once and number the batch consecutively from there (the later tickets are not on disk yet, so do not call it per-ticket).
3. Chunk the plan into ticket-sized units. Default to one ticket per plan section: a coherent slice that can be implemented and verified on its own, not one ticket per micro-step. Every ticket must produce real output (code, tests, or docs); never a ticket that only reads, researches, or scaffolds empty directories.
4. Set dependencies and order. Tickets run in parallel by default, and every dependency takes that away, so add one only when there is a clear justification: the ticket cannot be built or tested without something the other ticket creates (shared libraries before their consumers, types/spec before the code that uses them, e2e after the UI it covers). Changing the same file is not a justification on its own: merge conflicts are resolved on the merge train. Write the justification beside each dependency at sign-off, and write it into the `## Notes` section of the dependent ticket's `detail.md`. A dependency you cannot justify there is not added. Number IDs in execution order so a dependent ticket gets a higher number than what it depends on, and assign ascending `**Priority:**` (e.g. `10`, `20`, `30`, ...).
5. Settle every decision now, because `pb:next` and `pb:review` never ask for one (see [Decisions](../../../../docs/process.md#decisions)). Check each ticket against the project's rules and style guides, the affected spec and the code, and list every choice the plan leaves open. That includes anything a rule or style guide calls for that the plan does not mention and any approval a rule needs from the developer. Then show the proposed ticket list for sign-off: each ticket's ID, type, one-line description, and what it depends on. List the open choices separately, each naming its ticket, and ask the developer to resolve them. Write each answer into that ticket's Acceptance Criteria or Implementation Notes. A ticket with an unanswered choice is not created. Adjust on the developer's feedback (split, merge, reorder, re-scope) before writing anything.
6. Ask once for the whole batch where the tickets should land (no default):
   ```
   Where should these tickets go?
   1. todo, ready for pb:next to pick up
   2. backlog, captured for later; pull to todo when ready
   ```
   Accept `1`/`2`, or `todo`/`backlog`. All tickets in the batch share the chosen queue.
   Then ask once for the whole batch which platforms the tickets can run on (default `any`):
   ```
   Which platforms can these tickets run on? (linux, darwin, win32, comma-separated; or any)
   ```
   The developer may name different platforms for specific tickets.
7. Create each ticket in `state/tickets/<queue>/<id>/` from `templates/ticket-template/`:
   - `index.md`: ID, Type, Depends on, Priority, Platforms (omit the line for `any`), and a one-line description.
   - `detail.md`: Description, Acceptance Criteria, and Test Plan **derived from the plan's own Steps / Unit Tests / Smoke Tests / Verify sections**, not invented. Carry the plan's relevant guidance into Implementation Notes and Testing Notes. Where the plan calls for spec or testing-manual updates, fold them into the ticket that implements that slice (so the spec is authored by the work, not upfront).
   - A Test Plan is required. Use `N/A: <reason>` with a Manual Verification section only when the ticket has no testable behaviour. **A ticket that creates or changes a UI component may not use `N/A`, and may not defer its screenshots to a later ticket** (e.g. the e2e ticket that wires it in). If the slice adds or edits anything that renders, its Test Plan must require screenshots of that component (light and dark when the app has a light/dark mode setting, otherwise once in its default mode), rendered **in isolation** with sample props when no page consumes it yet. If a planned component cannot be screenshotted on its own, do not break it into a standalone ticket: bundle it with the first page that consumes it, or have the ticket add an isolated render/story harness, so screenshots are always possible.
   - **The final ticket archives the plan.** The last ticket in execution order (the one every other ticket depends on) gets an extra acceptance criterion: move the plan from `project/docs/plans/new/` to `project/docs/plans/done/` as part of that ticket's own committed, reviewed work, so the plan is archived on disk exactly when the last slice lands on main. This is a real file move in the project repo, not an output-less step; fold it into that ticket rather than creating a separate cleanup ticket.
   Commit each ticket: `bun ../scripts/commit-state.ts "add <id>" tickets/<queue>/<id>` (from `state/`).
8. Report the tickets queued, the queue they landed in, and the dependency graph.

## Example

```
Developer: break up the resource-utilization plan.

Proposed tickets (sign-off before I write them):
- resource-utilization-1 (Scaffolding): types + spec for cluster totals/health/workloads
- resource-utilization-2 (Feature): backend node requests + workload aggregation   (deps: -1)
- resource-utilization-3 (Feature): shared frontend utilization library             (deps: -1)
- resource-utilization-4 (Feature): shared utilization UI components                 (deps: -3)
- ...
- resource-utilization-9 (Test coverage): e2e + smoke coverage                       (deps: -4..-8)

Where should these go? 1. todo  2. backlog

(after agreement: todo)
Queued 9 tickets in todo/. -2 and -3 depend on -1; the UI tickets depend on -3;
e2e depends on the UI tickets.
```

## Next

Recommend the developer run:
- `pb:next`: if the tickets went to `todo/`.
- `pb:promote`: if they went to `backlog/`, when ready to work them.
