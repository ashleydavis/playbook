# Issues

An issue is a bug with a working repro case, filed as a ticket in `state/tickets/issues/`. `pb:next` works approved issues before `todo/`. The developer adds issues with `pb:issue:add` and decides on the ones agents file with `pb:issue:review`.

Chat messages are easily missed, so a bug that is only reported in chat is lost. Every agent files the bugs it finds here, as it finds them.

## What to file

File an issue for a bug in the project that the work in hand did not cause and does not cover, when all of these hold:

- **It has a working repro case.** You ran it on main and saw the bug. Main is the code in `project/`. Run it there without changing a tracked file.
- **It stands alone.** A new agent that has read only the ticket and the project can reproduce the bug, fix it and know when it is fixed, without asking anyone anything.
- **It is new.** No ticket in any queue covers it. Search the `index.md` and `detail.md` of every ticket in `issues/`, `todo/`, `backlog/`, `in-progress/`, `human-review/`, `merge-queue/` and `aborted/` for the files and the behaviour involved. A ticket's History often records a fault it has already fixed but not yet merged. An issue in `aborted/` was rejected by the developer, so never file it again.

What to do with the rest:

| What you found | What to do |
| --- | --- |
| A bug your own ticket's change causes | Fix it in your ticket |
| A bug you cannot reproduce, such as a test that failed once | Record it in your ticket's History, with what you saw and what you tried |
| An idea, a preference or a remark about the code | Leave it out |
| A security problem | Tell the developer in chat. Never write it in a ticket |
| A broken environment or a broken main | Follow [When something goes wrong](process.md#when-something-goes-wrong) |

## How to file an issue

Run the scripts from `state/`.

1. Write the repro case and run it on main. Use the fewest steps that show the bug.
2. Get an ID with `bun ../scripts/next-id.ts <prefix>`. The prefix is the affected feature's ID, or `misc` or `infra` when there is none. Add `--debug` for a Debug ticket.
3. Create the directory with `mkdir tickets/issues/<id>` (create `tickets/issues/` first if it is missing). When `mkdir` fails because the directory exists, another agent took the ID: go back to step 2.
4. Write `index.md` and `detail.md` as described below, and save the output of the repro run in `evidence/repro/`.
5. Commit it with `bun ../scripts/commit-state.ts "add <id>" tickets/issues/<id>`.

Then go back to your own work. Filing an issue never starts a fix.

## The ticket

It follows the [ticket template](../templates/ticket-template/), with these differences.

`index.md`:

- `**Type:**` is `Fix` when the cause is known, or `Debug` when it still has to be found.
- `**Approval:**` is `pending` when an agent found the bug, or `approved` when the developer added the issue.

`detail.md`:

- **Description** says what goes wrong, who it affects, where in the code it happens and what you were doing when you found it. It says which parts you observed and which you suspect.
- **Repro Case** is a section of its own after the Description. It gives:
  - the commit and platform it was run on
  - any data or setup it needs, with the commands that create it
  - the exact steps or commands
  - what should happen and what happens instead
  - how often it happens, when that is not every time
  - the path of the saved output
- **Acceptance Criteria** start with the repro case no longer showing the bug, then a test that covers it, then anything else that must hold. A Debug ticket uses the criteria in the [pb:debug](../.claude/commands/pb/debug.md) skill.

## Approval

The `**Approval:**` line says where an issue stands. Change it only with `bun ../scripts/set-approval.ts <id> <value>` (from `state/`).

| Value | Meaning | What happens next |
| --- | --- | --- |
| `pending` | Waiting for the developer | The developer picks it in `pb:issue:review` |
| `approved` | The developer added it or approved it | `pb:next` admits it before any `todo/` ticket |
| `revise` | The developer sent it back with a note | `pb:next` revises it and sets it to `pending` |

Only the developer approves an issue. An agent never sets `approved` on an issue it found.

An approved issue goes through the same stages as any other ticket and ends in `human-review/`. When the developer rejects the fix in `pb:review`, or `pb:reset` unwinds the run, it goes back to `issues/` and keeps its approval. A Fix ticket that comes from an approved Debug issue is filed in `issues/` as approved too.

A rejected issue moves to `aborted/` with the developer's reason in its History.

## Revising an issue

`pb:next` starts a sub-agent for each issue marked `revise`. The sub-agent:

- Reads the newest `Issue review: REVISE` entry in the History and changes the issue to match it.
- Runs the repro case again on main when it changed the steps or the expected result, and replaces the output in `evidence/repro/`.
- Checks the issue still meets everything under **What to file** and **The ticket**.
- Adds a dated History entry saying what it changed.
- Sets the approval to `pending`, which commits the issue.
- Fixes no code.
