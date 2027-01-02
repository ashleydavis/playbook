---
name: pb:review
description: "Invoke when there are tickets in human-review/ waiting for the developer to approve, reject, skip, abort, or defer. Walks the developer through each ticket (diff, captured evidence, tests, UI/CLI, docs), transcribes their notes to the right place, and moves the ticket to merge-queue/ on approval, back to todo/ on rejection, deletes it with its worktree and branch on abort, to backlog/ when deferred, or leaves it in human-review/ when skipped. Keywords: review, human review, approve, reject, abort, kill, abandon, drop, come back later, skip, backlog, defer, park, not ready, depends on, wait for, walk me through, sign off, check the work, review queue, code review, accept changes."
---

# pb:review

Walk the developer through the `human-review/` queue. This is the human approval gate: the one point in the loop where a person approves or rejects the work.

The developer drives this with a **review loop**: you show a numbered list of the reviewable tickets and ask which one to review, they select one, you walk them through it and resolve it, then you return to the same numbered list and question. Repeat until no reviewable tickets remain or the developer stops.

Walking through a ticket is itself a loop, the **inspect loop**: you print a numbered menu of ways to examine the work and the developer picks them in any order until they resolve the ticket. So the review loop (select a ticket) contains the inspect loop (examine that ticket).

You drive the whole thing with three scripts, and never anything else:

- `start-review.ts` once, to start the session.
- `format-ticket-selection.ts --mode pick-one-loop --queue human-review …` to render (and reprint) the numbered list, and the same script with `--mark <id> --outcome <x>` to record a ticket's outcome and reprint.
- `ticket-card.ts <id>` to get the selected ticket's summary card and inspect menu.

The numbered list persists for the session: once started, its rows, their order, and their numbers are fixed and never renumber, and a resolved ticket stays on the list (checked, with its outcome) even after it leaves `human-review/`. The scripts handle all of that; you just run them and paste what they print.

## Never ask for a decision

Every decision about a ticket was made when it was created (see [Decisions](../../../docs/process.md#decisions)). The developer is here to inspect finished work and approve or reject it, nothing else.

- Never ask the developer to choose an option, settle an open point or approve a value, and never offer to queue a follow-up ticket for one.
- When a ticket's History holds a question or a "for the developer to decide" note, never pass it on.
- The only things to ask for are which ticket to review, which inspect option to run, the outcome and the note a rejection requires.

## Never assume what the developer wants

- Do what the developer picked or asked for and nothing extra.
- Never create anything on their computer that they did not ask for, such as a test repo, a file or a directory.
- Keep all changes and testing inside the project directory (`project/`, which holds the ticket's worktree), unless the developer asks otherwise. Never use another project or repo on their computer to test with, never name one in the test steps and never search their computer for one.
- When a check needs something the project directory does not have, say what it needs and leave it to the developer to choose, create or ask for it.

## Never evaluate the ticket

Your evaluation of a ticket is not required and not wanted. It adds confusion and does not help the developer, who does the evaluating. On selecting a ticket, print its human rejections and its card, and nothing of your own.

- Never add findings, concerns, warnings about quality or a view on whether the work is complete. The one exception is the card's own worktree warning.
- Never look for problems in the ticket, its History, its evidence or its code unless the developer asks a question that needs it.
- Whether the acceptance criteria are met is recorded in `acceptance-check.md`, in the ticket's latest `evidence/implementation-N/`. When the developer asks about the criteria, read it there. The boxes in the ticket's `detail.md` are not a record of what is met, so never mention them.

## Output style

Follow the project's [output format](../../../docs/output-format.md) and [ticket selection menu](../../../docs/ticket-selection.md) (load once per session if not already in context). Mode: **`pick-one-loop`** with checklist variant. Specific to review:

- A review step is two things: *what to look at* (a path, command, or `file:line`) and *what to check*. Nothing else.
- **Show only, nothing trailing.** When the developer picks an inspect option (screenshots, diff, docs, tests) or asks to be shown anything, output the artifact and then go straight to the inspect menu. Add nothing in between or after (the one exception is the **What to look for** list of the screenshots and the video, options 1 and 2): no description of what it contains, no recap, no analysis, no verdict ("All correct", "Looks good", "Passes"). The developer asked to see it, not to be told about it, and the extra prose is also what makes them wait while you compose it. The verdict is theirs alone at this gate.
- Lead each bullet with the action: **Open `<path>`**, **Run `<command>`**, **Look at `<file>:<line>`**.
- On selecting a ticket, print its **human-rejection history** (Step 2), then the ticket's **summary card** as the script produced it: a short summary (name, description, changed-file, screenshot and video counts, evidence pass, test results) ending in the inspect menu. It is already concise, so print it as-is; do not expand the counts into full file or screenshot lists, and do not re-summarise or drop any of it. The full lists are behind the inspect menu, reached on demand. Apart from the human-rejection list, do not retell the History.

## Responses

The developer drives with these commands. Each has a single-letter (or short) alias and a full-word form; both are accepted.

| Command | Aliases | When | Does |
|---|---|---|---|
| Select | `<number>`, `<ticket name>` | At the ticket list | Selects the ticket to review (e.g. `1`, or `search-3`). |
| Inspect | `<number>` | At the inspect menu | Runs that menu option (show screenshots, show the video, run by hand, start it for you, run the tests, read/show the docs, view/show the diff). You either show the developer how, or perform it (describing what you will do first), then reprint the menu. |
| Approve | `a`, `approve` | In a ticket | Approves the ticket; moves it to `merge-queue/`. |
| Reject | `r: <text>`, `r`, `reject` | In a ticket | Rejects with notes (a note is required); moves it back to `todo/`. |
| Skip | `s`, `skip` | In a ticket | Leaves it in `human-review/` for later; no note needed. |
| Backlog | `bk`, `backlog` | In a ticket | Defers a sound ticket that is wanted but deprioritized for later; moves it to `backlog/` (optional reason). Re-admitted by `pb:promote`. |
| Abort | `ab`, `abort` | In a ticket | Kills the ticket; deletes the ticket, its worktree and its branch. |
| Stop | `q`, `quit`, `stop` | At the ticket list | Ends the review loop. |

A **ticket command** (`a`/`r`/`s`/`bk`/`ab`) **exits the inspect loop for the current ticket** at any point (the developer does not have to try every menu option first) and returns to the numbered ticket list. See [Resolve](#3-resolve).

Anything else the developer types at the inspect menu is treated as a **note** (transcribe it, see below) or a question (answer it); then reprint the menu and wait. Never run an option or resolve a ticket on your own: present the menu, then wait for the developer's pick.

## Steps

### 1. Start the session, list as a checklist, and ask

On the **first** time through, start the review session:

`(cd state && bun ../scripts/start-review.ts)`

This prepares the review and precomputes each ticket's card. It confirms the session is ready; it does **not** print the checklist. If it prints `No tickets in Human review.`, say so and stop.

Render the checklist with `format-ticket-selection.ts`. This is the **single render path** for the menu: you call it the same way for the first display and for every later reprint.

`(cd state && bun ../scripts/format-ticket-selection.ts --mode pick-one-loop --queue human-review --prompt 'Which ticket do you want to review? (number, ticket ID, or stop)')`

The script prints the checklist in a fixed order with fixed numbers (never reordered when items are checked off). See [docs/ticket-selection.md](../../../docs/ticket-selection.md) for the layout. The list never expires: only `start-review.ts` builds a new one, so never run that again during a review.

**Run `format-ticket-selection.ts` fresh and paste its exact output into your reply every single time you show the list, the first display and every reprint alike. The script does not show the checklist to the developer; you do.** Its output goes to the tool result (command output / terminal scrollback), which is not your message and the developer may never see it. To "show the list" you must copy the script's checklist into the body of your reply verbatim. **Hand-typing the checklist is never legal**: do not reconstruct it from memory, retype it, re-use a list you printed in an earlier turn, or replace it with a count or paraphrase like "7 tickets in human-review". The numbered list itself is the menu the developer acts on, so it must appear in full. Tickets move between turns (e.g. a rejection in another session), so a remembered list silently misrepresents the queue; the only trustworthy list is the one the script just printed.

Wait for the developer to reply with a number, a ticket name, or `q`/`quit`/`stop`.

Selection rules:
- An **unchecked** ticket: walk through it (Step 2).
- A **skipped** ticket (checked, still in `human-review/`): the developer may reselect it to look again or resolve it now.
- An **approved/rejected/backlogged/aborted** ticket (checked, gone from `human-review/`): tell the developer it is already resolved and reprint the checklist; do not reopen it.

The deep read stays delayed until a ticket is selected: for the list itself the card gives you the ticket's facts and the inspect menu. When a ticket **is** selected you read its `## History` once, to list its human rejections (Step 2). Beyond that, only open the rest of `detail.md` (Issues, acceptance criteria) and the `evidence/` tree when the developer drills into something the card does not carry, and only for the selected ticket, never all up front.

End the review loop when the developer stops (`q`/`quit`/`stop`), or when **every box is checked**. When all boxes are checked, say so plainly (e.g. "All tickets processed this pass; skipped ones remain in human-review for next time") so the developer knows the pass is exhausted.

### 2. Walk through the chosen ticket

When the developer selects a ticket (by number or name), walk them through that **one** ticket. Do not move on until it is resolved (approved, rejected, skipped, backlogged, or aborted).

**Everything in a review is inspected against the ticket's worktree (`project/worktrees/<id>`), and nowhere else.** The app you launch, the tests you run, the diff you show, the files you read to answer a question: all of it is the code in that worktree, which is the only place the ticket's unmerged changes exist. `project/` is `main` and does **not** contain them, so it is never a valid substitute for any part of a review. This is the one rule the whole gate rests on; every option below is an instance of it, not a separate decision. If you ever cannot inspect against the worktree (it is missing, or its HEAD does not match the ticket's commit), you **stop and say so** — you never review `project/` or any other tree in its place.

For the chosen ticket:

1. **Print the human-rejection history, then the summary card.** Get the card:

   `(cd state && bun ../scripts/ticket-card.ts <id>)`

   The card is a **short summary**: the ticket's name and Description, its changed-file, screenshot and video **counts** (not the full lists), the latest evidence pass, test results, test plan, commit, the `detail.md`/`evidence/` paths, and its tailored inspect menu. Present these two things, in this order:

   1. **Human rejections.** Read the ticket's `## History` (in its `detail.md`, path in the card) and list **every prior human rejection** of this ticket, oldest first: one line each, saying **what the developer rejected** and **a very brief note on how it was subsequently rectified** (from the rework/implementation entries that followed the rejection; write "not yet reworked" if none followed). This is **human** rejections only, a developer's decision at this gate ("Human review: REJECTED" entries), never failures. The History section can run to many lines, so read it in full: run `grep -n 'Human review' <detail.md path>` over the whole file (no line-window flags such as `-A` or `-B`), then read each hit's surroundings. Never conclude from a truncated or windowed read that there were no rejections. If the full read shows none, print `Human rejections: none.`
   2. **The summary card.** Print the card's output as the script produced it (its output goes to the tool result, which the developer may not see, so copy it into your reply). It is already concise: **do not expand the counts into full file or screenshot lists, and do not re-summarise or drop any of it.** The full detail lives behind the inspect menu (options 1 and 2 open the screenshots and the video, the diff options show the files), reached on demand. The card ends with the inspect menu, which is the developer's action prompt (Step 2). Print the ticket commands under it (see **Ticket commands** below). When there are screenshots you may add one line after it suggesting they start there.

   Only open `detail.md`/`evidence/` beyond the History read above when the developer asks for something they do not cover (the Issues, acceptance criteria, a specific transcript).

2. **Run the inspect loop.** The verbatim card you pasted in step 1 already ends with the tailored inspect menu, so it is on screen; do not retype it here. Let the developer pick options **in any order, one at a time**. Do not dump everything at once: run the picked option, then reprint the menu and wait. The full menu, before tailoring, is:

   ```
   1. Show the screenshots
   2. Show the video
   3. Run it by hand (I show you how)
   4. Start it for you (I launch the app, you explore it)
   5. Run the automated tests
   6. Show the doc changes (I show you the diff)
   7. Read the docs yourself (I point you to them)
   8. Show the code diff (I show you the diff)
   9. View the code diff yourself (I show you how)
   ```

   The card has already dropped options that cannot apply (no screenshots → no option 1; no doc changes → no options 6/7; no runnable code → no options 3/4) and numbered the rest. The option numbers in this skill are the full menu's. When the card has dropped an option, the ones after it have lower numbers, so go by the label beside the number the developer picked on the card. "Show the video" is never dropped: when the ticket has no video the card strikes it out, with a stroke character after each letter. Copy those characters as they are, and never replace them with `~~`, which shows as typed in a code block. Print the menu as given. When there are screenshots, suggest starting with them.

   **Preflight, mandatory before any run / launch / test / diff (options 3, 4, 5, 8, 9).** A ticket in `human-review/` is **unmerged**: its code lives only in its worktree at `project/worktrees/<id>` (branch `worktrees/<id>`), never in `project/`, which is `main` and does **not** contain the ticket's changes. The card names this worktree on a `Worktree (run / launch / diff from HERE, never project/):` line. Before you run, launch, test, or diff anything for this ticket you MUST:
   1. Use the card's worktree path as the working directory / `git -C` target. **Never launch, test, or `bun run` in `project/`** to inspect a ticket, and never take "from the repo root" in the testing manual to mean `project/` here: the repo root that matters is the ticket's worktree.
   2. Confirm it is the code under review: run `git -C project/worktrees/<id> rev-parse HEAD` and check it equals the card's `Commit`. The card already does this check and prints a `** WARNING **` line if the worktree is missing or its HEAD does not match.
   3. If the worktree is missing, its HEAD does not match the commit, or the card printed that warning: **STOP. Say so plainly and do not run, launch, test, or diff anything.** Do **not** fall back to `project/` or any other tree. A silent fall-back to `main` shows the developer the unfixed code and is exactly the failure this gate exists to prevent. Launching an app to prove a fix works while the running code does not contain the fix is never acceptable; the running code must be proven to be the ticket's code first.
   4. **Every command you run for these options must pin the directory in the command itself, as a subshell: `(cd project/worktrees/<id> && <command>)`.** Never issue a bare `bun start`/`bun run dev`/`bun test`/setup command and rely on the session's current directory: the session cwd is `state/` (or wherever you were launched), not the worktree, so a bare command runs from the wrong tree even when you "meant" the worktree. Do not describe a command as "rooted at the worktree" unless the `cd` is literally in the command string you are about to run: **the description you print must match the command you actually issue, character for character on the directory.** Saying you added the `cd` while running a bare command is the same wrong-tree failure wearing a correct label, and it is worse than the bare mistake because it reads as fixed.
   5. **Announce the location to the developer before you run anything.** State where the work lives and commit to it out loud first: print the worktree path and, for a launch, the exact line **`I will run the app from <path>`** (for tests, `I will run the tests from <path>`), where `<path>` is the ticket's worktree. Say it before the command, not after. This is a checkpoint for the developer: naming the path up front lets them catch a wrong one before it runs, instead of discovering it by clicking a broken app. The `<path>` you announce and the directory in the command you then run must be the same worktree.

   For each pick you either **show the developer how** to do it themselves, or **do it for them**. When you do it for them, **first print a one-line description of what you are about to do, then do it.** After the option finishes, reprint the menu and wait. The options:

   **Showing means pasting into your reply (mandatory, applies to every "show" pick and to any ad-hoc "show me ..." the developer types).** When the task is to *show* content (a file, a diff, a doc, command output), the content must appear **in the body of your reply as a fenced code block** (this is for text content; for screenshots and videos see options 1 and 2 below). Running `git show`/`git diff`/`cat`/`Read`/a test command does **not** count as showing it: command output and terminal scrollback are not your message and the developer may never see them. If you ran a command to fetch the content, copy the relevant content into your reply. For brand-new files, paste the file content itself, not a `+`-prefixed diff with repeated commit headers. Output the content and stop: add no description, recap, analysis, verdict, or summary after it (see **Show only, nothing trailing** in the Output style above). If the developer says they did not see what they asked for, assume it went to command output and re-send it inline.

   1. **Show the screenshots.** How depends on where the developer is (see **Where the developer is** in the [output format](../../../docs/output-format.md)).

      **On a mobile device:** when the screenshots' names do not start with `before-` or `after-`, first rename them as [docs/screenshots.md](../../../docs/screenshots.md) says. Then send every screenshot through the chat with the `SendUserFile` tool, one message for each pair, the before first and then the after, with both file names in the caption. The comparison page is not sent, because its images are separate files that do not go with it. Then print the What to look for list below.

      **At their computer:** open the pass's **comparison page**, `comparison/index.html` beside the card's screenshots directory, in a new browser window (`google-chrome --new-window <path>`, or the system's browser when Chrome is not installed). It shows every before screenshot beside its after. When the pass has no comparison page, or its screenshots' names do not start with `before-` or `after-`, first do what [docs/screenshots.md](../../../docs/screenshots.md) says for that pass, then open the page. When the page does not start with what the ticket is for, its rejections and what to look for, make it again the same way first. In the reply, print one line with the page's full path. **Never list the individual screenshots**, and never open them one by one in an image viewer. A `Read` of a PNG never counts as showing it in either place, because it produces a tool result, which the developer never sees in chat. The page has the What to look for list, so do not repeat it in the reply. On a mobile device, print a short **What to look for** list after the screenshots: a few simple bullets, taken from the ticket's acceptance criteria, saying what the screenshots should show (for example "the header row names Message, Author, Date and Hash", "the header stays in view after scrolling"). It says what to check, never whether it passes. **Then this option is done: return to the inspect menu.** Do not read other files, and add no description, analysis, or verdict.

      **Never ask the developer how they want the screenshots shown, and never ask which ones to open.** Picking this option is already the answer. Show every screenshot in the pass, however many there are, and never offer a subset.

      **Whenever you name a screenshot to the developer, give its whole file name**, starting with `before-` or `after-`. When the developer names one without that first word, say which of the two you are describing.
   2. **Show the video.** The card's `Videos:` line says whether there is one. How a video is recorded and named is in [docs/videos.md](../../../docs/videos.md).

      **When there is a video:** at the developer's computer, open every MP4 file in the card's videos directory in a new browser window (`google-chrome --new-window <path>`, or the system's video player when Chrome is not installed). On a mobile device, send each one through the chat with the `SendUserFile` tool, with its file name in the caption. In both cases print each video's full path, then a short **What to look for** list: a few simple bullets, taken from the ticket's acceptance criteria, saying what the video should show. It says what to check, never whether it passes. **Then this option is done: return to the inspect menu.**

      **When it is struck out:** the developer can still pick it. Tell them why the ticket has no video, in the words after `Videos: none.` on the card, then return to the inspect menu. Never record a video during a review and never offer to.
   3. **Run it by hand.** Do the Preflight above first. Work out which part of the app this ticket changed (from its card's changed-files and `detail.md`), then give the developer everything they need to run and explore it themselves **from the ticket's worktree** (`project/worktrees/<id>`), not `project/`. Pull the exact commands from the **testing manual** (`project/docs/testing-manual/`) if the project keeps one, else from the README or run docs; only if none exist, work them out from the code. Do not invent commands the project already documents. When the manual says "from the repo root", root the command at the worktree instead, as a subshell: `(cd project/worktrees/<id> && bun run dev)`. Cover all six, in order:
      1. **Point to the source of the commands.** Name the file and section (the testing manual, README, or run docs) that covers running the app and testing this feature, if the project documents it.
      2. **Setup commands.** The exact command(s) from the manual to set up (e.g. load database fixtures, start test clusters), rooted at the worktree.
      3. **Start command(s).** The exact command(s) from the manual to start the app, rooted at the worktree.
      4. **What to look for.** Exactly what in the app relates to the feature added or changed, and what they should see.
      5. **Tear down the app.** How to stop the app.
      6. **Tear down the setup.** How to remove the setup from step 2 (e.g. drop fixtures, delete test clusters).
   4. **Start it for you.** Do the Preflight above first, and stop if it fails. When the developer is on a mobile device they cannot see or use the app, so say that and send the screenshots as option 1 does, in place of launching it. **Announce the location before launching**: print the worktree path and the line `I will run the app from <path>` (see Preflight item 5), so the developer can catch a wrong path before it runs. Then launch the app with the start command as a subshell rooted at that worktree: `(cd project/worktrees/<id> && bun run dev)` (or the manual's start command). The `cd` must be literally inside the command you run; never a bare `bun run dev` relying on the session cwd. **Then verify the running app is actually the worktree's before you hand it over**: confirm the serving process is rooted under `project/worktrees/<id>` (e.g. read `/proc/<pid>/cwd` for the process on the app's port, or check the launch log shows the worktree path), not `state/`, `project/`, or your session cwd. If it is not rooted in the worktree, **kill it and stop**; do not hand the developer an app you have not confirmed is the ticket's code. Only once verified, print a **What to test** list: numbered steps, taken from the ticket's acceptance criteria and the testing manual, each saying what to do in the app (which repo or data to open, which view, what to click or press) and what they should see, covering every behaviour the ticket changed, ending with "Close the window when you are done." The steps use only repos and data inside the project directory (see **Never assume what the developer wants**). When a step needs something that is not there, say what it needs. **Do not drive or navigate the app yourself** (no clicking, typing, or routing): just start it and hand it over. The developer explores it and closes it themselves when they are ready.
   5. **Run the automated tests.** Do the Preflight above first. Say which tests you will run (the card's Test Plan / test results name which apply), then run them fresh in the foreground as a subshell rooted at the worktree, `(cd project/worktrees/<id> && <test command>)`, never `project/` and never a bare command (unit, smoke, and/or e2e, picking the levels that match what changed), and show the output.
   6. **Show the doc changes.** Run the diff of the docs this ticket touched (the card's `docsChanged` names them; use its `commit`), then **paste the diff content inline into your reply as a fenced ```diff block**, naming the files changed. Do not merely run `git`/the diff command and rely on terminal scrollback: the developer must see the actual diff in your message without asking again. Show the full diff: every changed file and every line of it. Never elide, truncate, collapse, or summarise any part, however large the diff.
   7. **Read the docs yourself.** Do not show the diff: tell the developer which doc files and sections this ticket touched (the card's `docsChanged`, under `project/docs/`) and how to read them, so they open and read the docs themselves.
   8. **Show the code diff.** Run the diff for the ticket's commit (the card's `commit`). When the ticket has more than one commit, run `git -C project diff HEAD...<commit>` instead, which is the ticket's whole change. Then **paste the diff content inline into your reply as a fenced ```diff block**, naming the files changed. Do not merely run `git show`/`git diff` and rely on terminal scrollback: the developer must see the actual diff in your message without asking again. Show the full diff: every changed file and every line of it. Never elide, truncate, collapse, or summarise any part, however large the diff.
   9. **View the code diff yourself.** Do not show the diff: give the developer the exact command(s) to find and view it themselves (e.g. `git -C project/worktrees/<id> show <commit>`, or `git -C project show <commit>` since the commit is reachable from the project repo too) or, when the ticket has more than one commit, `git -C project diff HEAD...<commit>`, naming the files changed so they know what to look at.

   **Ticket commands.** Every time the inspect menu is printed, print these lines under it:

   ```
   - a - approve
   - r: <text> - reject
   - ab - abort the ticket
   ```

   The developer leaves the inspect loop by resolving the ticket (`a`/`r`/`s`/`bk`/`ab`), which takes you to [Resolve](#3-resolve).

3. As they inspect, capture any **notes**. Notes can target whatever the developer is thinking about, not just the current ticket. Transcribe each note to the right place. When the place is not obvious, choose the closest one and say where the note went:
   - the current ticket's Notes section (or its History on rejection),
   - the current feature's Notes, behaviour, acceptance criteria, or open questions in `detail.md`,
   - other features (edits to their specs, or new tickets in `todo/` to cover the change),
   - docs (testing manual, user guide, how-it-works),
   - the roadmap (`project/docs/roadmap.md`) for forward-looking ideas.

### 3. Resolve

Then the developer approves, rejects, skips, backlogs, or aborts. **Rejection requires a note.** The outcome is recorded in the ticket's `detail.md`: append a dated entry to its `## History` section, the date taken from `date`, never estimated, then move the directory with `bun ../scripts/move.ts <id> <target-queue>` (run from `state/`). Abort deletes the ticket instead:
- **Approve:** append `- <date>: Human review: APPROVED by the developer.` to the History section, then move to `merge-queue/`.
- **Reject with notes:** append `- <date>: Human review: REJECTED by the developer: "<the developer's note>"` to the History section and move back to `todo/`, or to `issues/` when its `index.md` has an `**Approval:**` line, so an issue keeps its place ahead of `todo/`. **Record every issue the developer raises as a new unticked checkbox in the ticket's `## Issues` section** (create the section if absent), in addition to the History note, so `pb:next`'s dev stage must fix each one and tick it. It is the developer's explicit decision to rework the ticket: move it to `todo/`, and `pb:next` re-implements it with your notes. A person decides each round, so there is no cap.
- **Skip:** leave it in `human-review/` to return to later. No move, no note required. Return to the list; the skipped ticket stays and reappears there.
- **Backlog:** to `backlog/`. The developer is **deprioritizing a sound ticket for later**, it is still wanted but is not a contender for the current round (it is set aside). A reason note is **optional**; if they give one, append it to the ticket's History section before the move. Then move the directory to `backlog/`. `pb:next` never picks from `backlog/`, so the ticket waits there until `pb:promote` pulls it back to `todo/`. If the developer wants the current in-flight work **discarded** (so it is re-implemented from scratch on promotion), remove its worktree and delete its branch: `git -C project worktree remove --force project/worktrees/<id>` then `git -C project branch -D worktrees/<id>` (force-prune first with `git -C project worktree prune` if the worktree is already gone). The `backlog/` queue is the record that it is parked, not in flight.
- **Abort:** delete the ticket. The developer is killing it: the work is abandoned and will not be done, so nothing of the ticket is kept.
  1. Remove its worktree and delete its branch: `git -C project worktree remove --force project/worktrees/<id>` then `git -C project branch -D worktrees/<id>` (if the worktree is already gone, run `git -C project worktree prune` first, then delete the branch).
  2. Remove every dependency on it, because a ticket that depends on a deleted ticket can never start: in every ticket in `issues/`, `todo/` and `backlog/`, take the ID out of the `**Depends on:**` line in `index.md` (delete the line when it was the only dependency) and delete any note in `detail.md` that gives the aborted ticket as a reason for the dependency.
  3. Delete the ticket's directory: `rm -rf tickets/human-review/<id>` (from `state/`).
  4. Commit the deletion and the dependency edits together: `bun ../scripts/commit-state.ts "abort <id>" tickets/human-review/<id> tickets/todo tickets/backlog` (from `state/`), adding `tickets/issues` when an issue there changed.
  5. Tell the developer which tickets lost the dependency.

A rejection note from the human is a record, never a request for you to act on. Its content describes what the ticket should change, and `pb:next` implements it in rework. Even when a note is phrased as a request or a question, such as "Can we set the transition time to 5s?", it is not a request for you to make a change in the review session. The only action at this gate is to record the rejection and the note in the ticket's History and Issues, then move the ticket. Never edit the ticket's code, its worktree or any file to carry out a rejection note.

The `move.ts` calls above commit their own state change automatically, ticket-scoped, so the History note and `## Issues` edits you wrote into the ticket's `detail.md` before the move ride in that commit. For any **follow-up ticket** you queued in `todo/` from the notes, commit it separately: `bun ../scripts/commit-state.ts "add <id>" tickets/todo/<id>` (from `state/`).

Whatever the outcome, **record its outcome by marking it** (this reprints the checklist with the ticket checked off):

`(cd state && bun ../scripts/format-ticket-selection.ts --mode pick-one-loop --queue human-review --mark <id> --outcome <approved|rejected|skipped|backlog|aborted> --prompt 'Which ticket do you want to review? (number, ticket ID, or stop)')`

Every outcome checks the box: resolving it (approve/reject/abort) or deferring it (skip/backlog) all count as processed. The marked row stays visible with its outcome for the rest of the session, even once the ticket has left `human-review/`.

Once the ticket is marked, **return to the review loop**: paste the full checklist the `--mark` call printed into your reply (every processed ticket shown checked with its outcome, the rest unchecked) and ask "Which ticket do you want to review?" again. Do this after every outcome, and never replace the checklist with a summary or a list of only the tickets that are left. The one exception is when the developer has already named the next ticket, or several tickets to review in order: report the outcome in one line and go to the next named ticket without the checklist. After the last named ticket, show the checklist again. A skipped ticket stays in `human-review/` and remains selectable; an approved, rejected, backlogged, or aborted ticket has left the queue and cannot be reopened. Keep looping until the developer stops or every box is checked.

## Example

See the `pick-one-loop` checklist example in [docs/ticket-selection.md](../../../docs/ticket-selection.md). After the developer selects a ticket, the inspect loop and resolution proceed as below:

```
Developer: 1

Human rejections:
- 2026-07-12: rejected because typing still fired a request per keystroke. Rectified: added a 300ms debounce and an e2e test asserting one request after a burst.

[ticket-card.ts summary card, printed as-is:]
search-3: debounced search input

Description:
Debounce the search box so it only queries after the user stops typing, not on every keystroke.

Platforms: any
Changed files: 2 (1 code, 1 docs)
Docs changed:
  docs/spec/search/detail.md
Latest evidence pass: implementation-2 / review-1
Test results:
  unit: 12 passed
  smoke: exit 0
Screenshots: 2 (in state/tickets/human-review/search-3/evidence/implementation-2/screenshots)
Videos: 1 (in state/tickets/human-review/search-3/evidence/implementation-2/videos)
Commit: 1a2b3c4
Detail: state/tickets/human-review/search-3/detail.md
Evidence dir: state/tickets/human-review/search-3/evidence

Inspect menu:
1. Show the screenshots
2. Show the video
3. Run it by hand (I show you how)
4. Start it for you (I launch the app, you explore it)
5. Run the automated tests
6. Show the doc changes (I show you the diff)
7. Read the docs yourself (I point you to them)
8. Show the code diff (I show you the diff)
9. View the code diff yourself (I show you how)
(Suggest starting with 1.)

Developer: 1
- Opened state/tickets/human-review/search-3/evidence/implementation-2/comparison/index.html.
[menu]

Developer: 2
- Opened state/tickets/human-review/search-3/evidence/implementation-2/videos/type-in-search-box.mp4.
What to look for:
- The results stay as they are while the text is being typed.
- The results change once, shortly after the typing stops.
[menu]

Developer: 5
- I'll run the unit + smoke tests for search-3 in the foreground.
- unit 12 passed, smoke exit 0. [output shown]
[menu]

Developer: placeholder should say "Search docs".
- Note -> search/detail.md behaviour; follow-up todo/search-6 (placeholder copy).
- Approve search-3 -> merge-queue/.
- Mark: format-ticket-selection.ts --mark search-3 --outcome approved (reprints the checklist).

Developer: search-5

Human rejections: none.

[ticket-card.ts summary card for search-5: name, Description, counts, evidence, inspect menu with "Show the video" struck out]
Developer: 2
- search-5 has no video: This ticket only changes the text of a label. The label does not move or respond to the mouse or keyboard.
[menu]

Developer: ab, not shipping it.
- Removed search-5's worktree and branch, removed it from search-6's Depends on, deleted tickets/human-review/search-5.
- Mark: --mark search-5 --outcome aborted (reprints the checklist).

Developer: search-7

search-7, saved searches
Developer: bk, not needed this round.
- Backlog reason -> search-7 History. Moved -> backlog/. pb:promote re-admits it.
- Mark: --mark search-7 --outcome backlog (reprints the checklist).

Developer: s

search-4, result ranking
Developer: s, come back to it later.
- Skipped. Left in human-review. Mark: --mark search-4 --outcome skipped (reprints the checklist).

All tickets processed this pass; search-4 (skipped) remains in human-review for next time.
```

## Next

Recommend the developer run:
- `pb:next`: to land approved tickets and continue the loop.

