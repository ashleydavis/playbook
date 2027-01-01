---
name: pb:issue:review
description: "Invoke when there are issues agents found waiting for the developer's decision. Lists the issues waiting for approval and shows each one with its repro case and acceptance criteria. The developer approves it (pb:next fixes it before todo/), rejects it (moves to aborted/) or sends it back with a note to be revised. Keywords: issue review, review issues, approve issue, reject issue, revise issue, triage, triage bugs, pending issues, bugs found."
---

# pb:issue:review

Walk the developer through the issues waiting for approval in `issues/`. This decides whether a bug an agent found is worth fixing. The fix itself is reviewed later in `pb:review`. How issues work is in [docs/issues.md](../../../../docs/issues.md).

## Output style

Follow the project's [output format](../../../../docs/output-format.md) and [ticket selection menu](../../../../docs/ticket-selection.md) (load once per session if not already in context). Mode: **`pick-one-loop`**. Specific to this skill:

- Run the list script fresh and paste its exact output into the reply every time the list is shown.
- Show an issue as it is written. Add no opinion on whether to approve it.
- Record a note, never act on it. Change no code during the review.

## Steps

### 1. List the issues

Start the review once: `(cd state && bun ../scripts/start-review.ts --queue issues)`. If it prints `No tickets in Issues.`, say that no issue is waiting for approval and stop. Never run it again during the review, because the numbers would change.

Show the list, now and every time it comes back:

`(cd state && bun ../scripts/format-ticket-selection.ts --mode pick-one-loop --queue issues --prompt 'Which issue do you want to review? (number, ticket ID, or stop)')`

### 2. Show the chosen issue

Read its `index.md` and `detail.md` in `state/tickets/issues/<id>/`, then print:

1. Its ID, title, type and priority.
2. Each earlier `Issue review: REVISE` note in its History, with one line on what was changed for it. Leave this out when there are none.
3. Its Description, Repro Case and Acceptance Criteria in full.
4. These commands:

   ```
   - a - approve
   - r: <reason> - reject
   - v: <note> - send back to be revised
   - s - skip
   - repro - run the repro case and show its output
   ```

Then wait. The full words `approve`, `reject`, `revise` and `skip` work too. Answer a question about the issue, then print the commands again.

For `repro`, say what will be run and where, run it on main in `project/` without changing a tracked file, and paste the output. When it needs the app's window, give the steps to the developer instead.

### 3. Record the decision

Take the date from `date`. Write the History entry in the issue's `detail.md` before running the script, so both go in one commit.

- **Approve:** add `- <date>: Issue review: APPROVED by the developer.`, then `(cd state && bun ../scripts/set-approval.ts <id> approved)`.
- **Reject:** a reason is required, because it is what stops the same bug being filed again. Add `- <date>: Issue review: REJECTED by the developer: "<reason>"`, then `(cd state && bun ../scripts/move.ts <id> aborted)`.
- **Revise:** a note is required. Add `- <date>: Issue review: REVISE, from the developer: "<note>"`, then `(cd state && bun ../scripts/set-approval.ts <id> revise)`. `pb:next` revises the issue and it comes back in a later review.
- **Skip:** change nothing.

Then mark it, which prints the list again:

`(cd state && bun ../scripts/format-ticket-selection.ts --mode pick-one-loop --queue issues --mark <id> --outcome <approved|rejected|revise|skipped> --prompt 'Which issue do you want to review? (number, ticket ID, or stop)')`

Paste the list and wait for the next pick. End when the developer stops or every box is ticked.

## Example

```
Review (0 of 2 done)
[ ] 1. toolbar-4, The toolbar covers the end of the breadcrumb trail in a narrow window.
[ ] 2. infra-7, The test script leaves servers running when a check fails.

Which issue do you want to review? (number, ticket ID, or stop)

Developer: 2
[infra-7: description, repro case, acceptance criteria and commands]
Developer: v: say which servers are left running
- infra-7 goes back to be revised.

Review (1 of 2 done)
[ ] 1. toolbar-4, The toolbar covers the end of the breadcrumb trail in a narrow window.
[x] 2. infra-7, The test script leaves servers running when a check fails. (revise)
```

## Next

Recommend the developer run:
- `pb:next`: to fix the approved issues and revise the ones sent back.
