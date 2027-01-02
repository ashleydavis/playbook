# Decisions

A chronological log of decisions about the Playbook process: what changed and why. Newest first. Each entry has a date, a one-line title, and a short "what / why" body. This is not a queue or a status file and it never tracks in-flight work; for that, run `/pb:status` (which summarises the live ticket queues) or `/pb:board`.

## 2027-01-02: The review shows the full ticket list after every outcome

**What:** `pb:review` states that the agent pastes the full checklist into its reply after every outcome, never a summary of it. When the developer has already named the next ticket, or several to review in order, the agent goes to the next one without the checklist.

**Why:** An agent replaced the checklist with a one-line summary of the tickets left, so the developer could not see the list. The command had no rule for a developer who had already named the next ticket.

## 2027-01-01: Bugs found during the work go to an issues queue

**What changed:** bugs have their own queue, `issues/`, which `pb:next` works before `todo/`. Agents file the bugs they find outside their own ticket, and the developer adds theirs with `pb:issue:add`. Every issue needs a working repro case, acceptance criteria and enough context for a new agent to fix it without asking anything. An `**Approval:**` line says whether the developer has approved it. `pb:next` works only on approved issues. `pb:issue:review` lets the developer approve, reject or send back the rest, and `pb:next` revises the ones sent back. An agent records a bug it cannot reproduce in its ticket's History instead. A bug the developer reports that cannot be reproduced becomes a Debug ticket. Rejected issues are kept in `aborted/` so the same bug is not filed again. The rules are in [issues.md](issues.md).

**Why:** agents reported bugs only in chat, where the developer did not see them or act on them. Filing each one straight into `todo/` would have flooded it with work nobody had asked for. Approval keeps that decision with the developer, and the repro case keeps out reports that cannot be acted on.

## 2027-01-01: Tickets are implemented while the merge train runs

**What changed:** the merge train takes the first of the `Max parallel jobs` slots, and `pb:next` admits and implements tickets in the remaining slots at the same time. When the merge lands, tickets that were waiting for the merged ones are admitted in the same turn. This replaces the rule that approved tickets land on main before any new work is admitted.

**Why:** one sub-agent does the whole merge, so the other slots sat idle until it finished. The developer asked for them to be used.

## 2027-01-01: Animations and interactive elements get a video

**What changed:** the Dev stage records a short video, usually one, when a ticket adds or changes an animation or an interactive element. Otherwise it writes why there is no video, and the Rules check stage checks that the pass has one or the other. [videos.md](videos.md) says when and how to record. The inspect menu in `pb:review` has "Show the video" straight after the screenshots, so the options after it have new numbers. The option is always there. When the ticket has no video it is struck out, and picking it gives the recorded reason. A ticket with neither a video nor a reason is described as built before Playbook recorded videos.

The option is struck out with a Unicode stroke character after each letter, because the card is shown in a code block where markdown's `~~` is not rendered. Videos are recorded on a virtual display that holds only the app, so the developer's own screen is never captured.

**Why:** a screenshot cannot show how something moves or responds, so the developer had to run the app to see it. The developer asked for the fewest videos that show a feature in action. They also asked for the option to stay in the menu when there is none.

## 2027-01-01: Never assume what the developer wants

**What changed:** `pb:review` has a section that bans assumptions about what the developer wants and bans creating anything on their computer that they did not ask for. All changes and testing stay inside the project directory unless the developer asks otherwise.

**Why:** while starting an app for a review, the agent assumed the developer wanted a separate test repo to stage files in and began to create one. The developer had not asked for it. The agent then searched their other projects for a repo with changed files and gave test steps that used one of them, which the developer had not asked for either.

## 2027-01-01: Showing something depends on where the developer is

**What changed:** [output-format.md](output-format.md) has two ways to show something. At their computer, it opens on the screen. On a mobile device, it goes through the chat, with images and files sent by the `SendUserFile` tool. `pb:review` opens the comparison page in the first case and sends the screenshots in the second.

**Why:** a developer on a mobile device sees only the chat, so a window opened on the computer shows them nothing. The developer asked for the difference.

## 2027-01-01: Screenshots are named before- or after- and shown on a comparison page

**What changed:** [screenshots.md](screenshots.md) sets how screenshots are named and how to make the pass's comparison page. Every file name starts with `before-` or `after-`. The page shows thumbnails of each pair, a pair opens as a full page comparison, and either side of that opens the screenshot itself. The page starts with what the ticket is for, its rejections and what to look for. The dev stage makes the page with `scripts/make-comparison-page.ts`, which fills the templates in `templates/comparison-page/` from the screenshots and a data file, `comparison-summary.json`. The data file also holds annotations: boxes and labels the page draws over an after screenshot to show what to look for, with a switch between the plain and the annotated version. They are drawn from data and not saved as a third image, so the two versions always match. `pb:review` opens it in place of opening each screenshot in an image viewer, and no longer lists the screenshots' paths.

**Why:** a ticket kept its screenshots in `before/` and `after/` directories with the same file names in both. The image viewer showed only the file name, so the developer could not tell which one they were looking at. The ticket also had more than a hundred screenshots, and the list of their paths filled the reply. The developer asked for the names, the page and the shorter reply, and for the page to say what they are reviewing. They also asked for templates that only need data and screenshots, so every ticket's page looks the same and a change to the layout is made in one place, and for the annotations, for new screenshots only.

## 2027-01-01: pb:review never evaluates a ticket

**What changed:** on selecting a ticket, `pb:review` prints its human rejections and its card, with no findings or concerns of its own. `docs/process.md` says that `acceptance-check.md` is the record of whether the acceptance criteria are met, not the boxes in the ticket's `detail.md`.

**Why:** a review reported a ticket's unticked boxes as a problem when its `acceptance-check.md` recorded every criterion as met. The developer said that the review's own evaluation does not help and adds confusion.

## 2027-01-01: The review list never expires

**What changed:** the review snapshot has no time limit. `format-ticket-selection.ts` no longer rebuilds it, and the `--max-age` option and the `updatedAt` stamp are gone. Only `start-review.ts`, which `pb:review` runs once at its start, builds a new one.

**Why:** a snapshot untouched for six hours was rebuilt from the live queue. A review that ran overnight was renumbered part way through and its resolved tickets dropped off the list. The developer asked for the list never to expire.

## 2027-01-01: Every decision about a ticket is made when it is created

**What changed:** `docs/process.md` has a Decisions section. The skills that create tickets (`pb:add`, `pb:todo:break`, `pb:plan:break` and `pb:docs`) check each ticket against the project's rules and style guides, ask the developer about every open choice and write the answers into the ticket. `pb:next` stages settle anything the ticket does not cover and never leave a question behind. `pb:review` never asks for a decision: the developer inspects the work and approves or rejects it.

**Why:** a ticket reached review with a "for the developer to decide" note in its History, and the review passed it on as questions. One was about something the style guide called for and the ticket did not mention, which should have been settled when the ticket was created. The developer said that all decisions are made when tickets are created.

## 2026-12-31: The pb:next parent gives sub-agents only the instructions the process requires

**What changed:** `pb:next` says what a sub-agent's prompt holds: the ticket, its worktree and ticket directory, and the process docs or completion criteria to follow. The parent never adds instructions of its own.

**Why:** during a run the parent added its own checks and limits to the stage prompts. One of them led a test stage to make a change that no process doc had asked for. The developer said that giving sub-agents such instructions is not the parent's job.

## 2026-12-31: pb:todo:break makes a Debug ticket only when the item asks for one

**What changed:** `pb:todo:break` turns a todo item about a fault with an unknown cause into a Fix ticket, whose acceptance criteria are to reproduce the fault, prove its cause and fix it. It makes a Debug ticket only when the item's text specifically asks for one.

**Why:** the command made a Debug ticket for every item whose cause was unknown, so a fault the developer wanted fixed needed a second ticket before any fix. The developer asked for the change.

## 2026-12-30: pb:next checks for a running agent before starting one

**What changed:** before `pb:next` starts any sub-agent, it lists the running sub-agents and checks that none is already working on the same ticket or the merge chain. When one is, it waits for that agent to return.

**Why:** a run had two merge agents on the same ticket in the same worktree. The second noticed the first and stopped without changing anything, but the two could have overwritten each other's conflict resolutions. The instructions said to start one merge agent and never said to check for one already running. The developer asked for the check.

## 2026-12-30: Stages run individual tests as they work and all tests at the end

**What changed:** `docs/process.md` has a Which tests to run section, and the ticket types, `pb:next` and the handbook follow it. The dev stage runs individual tests while it writes code and all tests at its end. Every other stage runs individual tests for its own changes and all tests when it checks everything. An investigation runs the fewest tests it needs. All tests are run the way the project's rules say to, and a check the project's own tooling skips as unchanged counts as passed. This replaces the rule that every check is always run fresh.

**Why:** every stage re-ran every check even when no code had changed since it last passed, which overrode project tooling built to skip unchanged checks and made slow suites most of a ticket's time. Playbook names no script, because each project defines how its own tests are run. The developer set out these rules.

## 2026-12-30: Changing the same code is never a reason for a dependency

**What changed:** `docs/process.md`, the handbook, `pb:add` and `pb:docs` say when a ticket may depend on another: only when it cannot be built or tested without something the other ticket creates, renames, moves or restructures. Changing the same code is never a reason. `pb:plan:break` and `pb:todo:break` had this rule already.

**Why:** `pb:add` had no rule on dependencies, so a new ticket was made to wait for another only because both changed the same code. That held up work that could have run in parallel, to avoid conflicts the merge train resolves anyway. The developer rejected the dependency and asked for the rule.

## 2026-12-28: The review outcome is recorded in the ticket's detail.md History

**What changed:** The ticket rule (`templates/state/tickets/CLAUDE.md`) said a ticket in `human-review/` is read-only except for writing the approve/reject outcome into `index.md`, while the `pb:review` skill writes the outcome into `detail.md` and never said what an approval records. The ticket rule now says the outcome is a dated entry appended to the ticket's `detail.md` History section, and `pb:review` gives the exact entry for an approval (`- <date>: Human review: APPROVED by the developer.`) and for a rejection (`- <date>: Human review: REJECTED by the developer: "<note>"`).

**Why:** during a human review the two docs disagreed on where the outcome goes, and nothing said what an approval writes, so the review could not proceed on the process alone. The developer asked for the process to be fixed.

## 2026-12-03: pb:queue lists a whole queue

**What changed:** Added `/pb:queue <queue>`, backed by `scripts/queue-tickets.ts`. It lists every ticket in one queue, one line per ticket: the ID, the ticket's one-line description and the tickets it depends on. It has no display cap; `pb:board` keeps its five-ticket cap.

**Why:** `pb:board` shows at most five tickets per queue, so a large queue could not be read in full. The developer asked for a command that lists a whole queue.

## 2026-12-02: pb:next runs at most Max parallel jobs tickets in parallel

**What changed:** `config.md` holds the Playbook's global settings and sets Max parallel jobs to 2. `pb:next` keeps at most that many tickets in flight: `todo` and `in-progress` together never hold more, and no more than that many sub-agents run at once. `next-tickets.ts` reads the setting from `config.md`. The run still drains every queue: when a ticket leaves `in-progress/`, the next actionable `todo/` ticket is admitted on a later turn. Docs refer to the setting by name.

**Why:** ten tickets building and testing in parallel put too much load on the developer's computer. The developer asked for the cap to be lowered to two. Keeping the value in one config file means changing it does not mean editing every doc that mentions the limit.

## 2026-11-26: The pb:next goal leaves out the backlog

**What changed:** the goal that `pb:next` prints now covers only the tickets in `todo/`, `in-progress/` and `merge-queue/`, and says tickets in `backlog/` are left alone.

**Why:** the goal said every ticket must end in `human-review/` or `done/`, or wait on a dependency. Backlog tickets are parked on purpose and are none of those, so the goal's check could never pass while any were parked, and it kept rejecting a finished run.

## 2026-11-26: The merge train is a chain of the tickets' own branches, and the checks run once

**What changed:** the merge train no longer uses an extra worktree or branch. It chains the approved tickets' own branches: main => ticket 1's branch => ticket 2's branch => ... => ticket N's branch => main. Ticket 1's branch is rebased onto main's tip in its own worktree, ticket 2's onto ticket 1's, and so on. When a ticket conflicts, `merge-ticket.ts stack` leaves the rebase in progress in that ticket's worktree and reports the ticket, its worktree, its conflicted paths and the tickets after it. The merge agent resolves the conflicts there, keeping both sides' behaviour, and runs `merge-ticket.ts resume`, which continues the rebase and stacks the rest. The post-merge checks run once, in ticket N's worktree, on the finished chain, and nothing runs a check before that. If they fail, the agent reads the failure, fixes it with a commit on ticket N's branch and runs them again; it never tests the tickets one by one. `merge-ticket.ts land` then fast-forwards main to ticket N's branch and moves every ticket to `done/`. The `conflicts/` queue and the `pb:next` conflicts step are removed from the process: `next-tickets.ts` and `pb:board` no longer report the queue, and `move.ts` still accepts the name only so an old state repo's leftover ticket can be moved out. `merge-ticket.ts` has three commands now (`stack`, `resume`, `land`); `build` and `discard` are gone.

**Why:** this replaces an awkward merge train that did not work well with a scheme that should mean less work, fewer checks and a quicker merge. Conflicted tickets used to be rebased separately onto the same main, so they conflicted with each other again when the train stacked them, and checks ran more than once. Resolving each conflict where the earlier tickets are already in place removes the second conflict and the extra checks, and with no train worktree or branch there is nothing extra to build, check and discard.

**Deliberate difference from "merge then test":** main is fast-forwarded only after the checks pass on ticket N's branch, so main does not move before they do. Every other step follows the merge-then-test order.

## 2026-11-26: pb:next never runs more than 10 agents at once

**What changed:** `pb:next` runs at most 10 sub-agents at the same time, across all queues, and starts the next only when one returns.

**Why:** a run with every conflicted ticket in parallel started builds and tests for each at once and overloaded the developer's computer.

## 2026-11-26: pb:review says what to look for in the screenshots

**What changed:** after `pb:review` opens a ticket's screenshots and lists their paths, it prints a short "What to look for" list from the ticket's acceptance criteria: what each screenshot should show, never a verdict. This is the one exception to showing an artifact with nothing after it.

**Why:** the developer opened the screenshots with nothing to say what the change was meant to look like, and asked to be reminded each time.

## 2026-11-26: pb:review gives a What to test list when it starts the app

**What changed:** when `pb:review` starts the app for the developer, it prints a numbered "What to test" list after confirming the app runs from the ticket's worktree: each step says what to do in the app and what the developer should see, covering every behaviour the ticket changed, from its acceptance criteria and the testing manual.

**Why:** the skill said only to tell the developer what to look at, so the developer got a loose pointer or nothing and had to work out the checks themselves. The developer found the numbered steps useful and asked for them every time.

## 2026-11-25: Aborting a ticket deletes it and every dependency on it

**What changed:** when `pb:review` aborts a ticket, it deletes the ticket's directory, its worktree and its branch, instead of moving the ticket to `aborted/`. It also takes the ticket's ID out of the `**Depends on:**` line of every ticket in `todo/` and `backlog/` and deletes the notes that give it as the reason for a dependency, and commits all of it as one state change. `pb:review` prints the ticket commands (`a`, `r: <text>`, `ab`) under the inspect menu every time it shows the menu.

**Why:** the developer wants an aborted ticket gone, not kept. A ticket is actionable only when every dependency is in `done/`, and an aborted ticket never gets there: aborting a ticket that many others depended on left all of them, and every ticket that depended on those, blocked with nothing in the report to say why. The developer also did not know which commands resolve a ticket, because the menu did not show them.

## 2026-11-24: Tickets are rebased onto main, so main's history has no merge commits

**What changed:** `merge-ticket.ts build` replays each ticket's own commits onto the train tip with a rebase and fast-forwards the train, instead of merging the ticket's branch with a merge commit. The rebase runs on a detached copy of the ticket's commits in the train worktree, so the ticket's branch is never moved and a discarded train leaves it as it was. The `conflicts/` step rebases the ticket's branch onto main in its worktree instead of merging main into it. `CLAUDE.md` makes rebasing a ticket's worktree branch the one exception to the ban on rewriting history; main is never rewritten.

**Why:** merging gave main one merge commit per ticket plus one per conflict fix: a session that landed 25 tickets added 50 merge commits next to 39 others. The developer wants a flat history on main. A ticket's worktree branch is used only by that ticket's agents, so rebasing it rewrites nothing anyone else holds.

## 2026-11-23: Break commands add a dependency only with a written justification

**What changed:** `pb:todo:break` and `pb:plan:break` add a dependency only when a ticket cannot be built or tested without something another ticket creates. Changing the same file or component is no longer a reason on its own. Each dependency's justification is written into the `## Notes` section of the dependent ticket's `detail.md`, and a dependency that cannot be justified there is not added. Dependencies stated in a todo item are still always followed.

**Why:** adding a dependency wherever two tickets changed the same file chained a run of tickets in one area, so they ran one per round instead of in parallel and a batch that could finish in an evening was going to run past midnight. Merge conflicts are resolved on the merge train and cost far less than lost parallelism.

## 2026-11-23: pb:todo:break follows stated dependencies and works out the rest

**What changed:** `pb:todo:break` always sets `Depends on:` and `Priority:` from any dependency or order an item's text states, such as "do this first" or "all other tickets depend on this one". It then checks every ticket against every other in the code, adds a dependency where one creates, renames, moves or restructures something another uses or both change the same component or file, and gives the reason for each at sign-off.

**Why:** the skill treated every item as independent unless it judged a dependency necessary, so a dependency written in the todo list was followed only when the agent happened to agree with it, and unstated ones were found only by chance.

## 2026-11-15: Every stage gets a new sub-agent

**What changed:** `pb:next` starts a new sub-agent for each stage of a ticket and for each re-run of a stage, and never continues a sub-agent from an earlier stage or run. The handbook and the ticket types README say so.

**Why:** the instructions said to spawn a sub-agent per stage but did not forbid continuing an earlier one, which carries that sub-agent's whole conversation into the next stage. Each stage is meant to start with no memory of the one before and work only from the worktree and the ticket's files.

## 2026-11-02: Agent review, failures and blocked/ removed; each ticket type has its own stages

**What changed:** the `agent-review/` and `blocked/` queues are gone, and so are their sub-agent, `pb:unblock`, the `**Failures:**` count, `fail-ticket.ts` and `reset-failures.ts`. A ticket in `in-progress/` goes through the stages for its type, in order, each run by its own sub-agent. Each type's stages and their instructions are in a file in `docs/ticket-types/`, and Work is the default type: Fix and any type with no file use `work.md`, whose stages are dev, test, rules check and commit, with commit moving the ticket to `human-review/`. Debug tickets run investigate then prove root cause. A ticket never fails: no stage sends it back, a stage that does not finish runs again, a ticket whose checks fail on a merge train goes to `conflicts/`, and only an environment problem or a broken main stops the run. The review standard, `review-N/` evidence and `rules-check.md` are no longer written. `pb:review` loses its block action.

**Why:** a reviewer that rejected back to `todo/` made tickets go back and forth between implement and review, through `blocked/` at times, with no way to tell how many rounds a ticket would take to reach human review. Each stage now fixes what it finds itself, so there is no loop between stages, and different kinds of work get stages that suit them.

## 2026-11-01: Unit test coverage is measured over every changed file and smoke tests never count

**What changed:** The review standard in `pb:next` rejects a ticket when a changed file has less than 100% unit test coverage. A rules check verdict on a coverage rule must cite the unit test coverage of every changed file. A smoke test never counts towards unit test coverage and never excuses a missing unit test.

**Why:** an implementer left an entry file with no unit tests and marked the 100% coverage rule as met, saying the smoke test covered it. Its coverage report showed 100% only because the tool counted just the files a test imported.

## 2026-11-01: The implement sub-agent checks before it commits

**What changed:** the implement sub-agent of `pb:next` judges its uncommitted changes against The review standard before its first commit, fixes faults in the working tree until a check finds nothing, captures the evidence from that run and then commits once. Only a fault found after the commit gets a new commit.

**Why:** it judged its committed branch and fixed each fault in a new commit. Each new commit made the evidence already captured stale, so every check and capture ran again. One ticket made three commits in its first pass and was still in implementation 43 minutes in.

## 2026-11-01: A pass after a rejection only fixes the issues review raised

**What changed:** when the implement sub-agent of `pb:next` reworks a rejected ticket, its code changes are only those that fix the unticked issues in `## Issues`. It still re-captures the full evidence set for the code at HEAD.

**Why:** a ticket was rejected four times, each time on new faults. Changes beyond the raised issues give each review new code to find faults in.

## 2026-11-01: Implement and agent review share one review standard

**What changed:** `pb:next` has a new section, The review standard: what is judged, the evidence check, the checks and every reason a ticket fails review, including the Fix ticket conditions. Agent review judges against it and rejects a ticket only on its points. The implement sub-agent reads it before it starts, delivers work that meets it and judges its own branch against it in the same order before handing over. What is judged is the code at the worktree's HEAD, as one diff from the point the branch left main, so a problem fixed in a later commit counts as fixed.

**Why:** the implementer's instructions and the reviewer's were written separately and had drifted: the implementer was not told the Fix ticket conditions, was asked only for the Test Plan tests, compile and lint where review runs every check the project defines, and neither said whether review judges the latest pass or the whole branch.

## 2026-11-01: pb:next sub-agents have no turn limit

**What changed:** no `pb:next` sub-agent has a turn limit any more. The implement, conflicts and merge train sub-agents stopped after 20 turns and the agent review sub-agent after 10. Each now works until its job is done, and running out of turns is no longer a failure.

**Why:** the implement sub-agent now runs the full agent review on its own work and repeats it until a run finds nothing, which the 20 turns did not allow for. Agent review now checks every rule one by one, which 10 turns did not allow for. Running out of turns counted as a failure against the ticket.

## 2026-11-01: Implement follows the agent review steps exactly before handing over

**What changed:** the implement sub-agent of `pb:next` runs the agent review steps exactly on its own committed branch: the evidence check, the deterministic checks, the judgement checks, the diff review against the acceptance criteria and every rejection condition. It fixes each fault in a new commit and runs the review again until a run finds nothing, and only then moves the ticket to `agent-review/`. `rules-check.md`, for both agents, lists every rule in every rule file that applies, one by one, with a verdict and its basis. A verdict for a whole file is missing evidence. The commit title and description stay the one difference: the implementer checks them before each commit and agent review never judges them.

**Why:** a ticket failed agent review four times, each time on rule faults the implementer's own rules check had passed. Running a lighter check than the reviewer let faults through that the reviewer then found. Its `rules-check.md` gave one verdict per rule file, calling `zig.md` and `typescript.md` compliant while the code broke a rule in each.

## 2026-11-01: Implement records an acceptance check, and review never judges the commit message

**What changed:** the implement sub-agent of `pb:next` writes `acceptance-check.md` to `evidence/implementation-N/`: every acceptance criterion, whether the code meets it and the evidence that proves it. Agent review first checks the latest implement pass holds every piece of evidence it needs and rejects the ticket at once when any is missing, and the implement sub-agent is told so. Agent review no longer checks or judges the commit title or description. The implement sub-agent checks them against the rules before it commits and records that in `rules-check.md`.

**Why:** the implement sub-agent recorded no evidence of checking its work against the acceptance criteria. A commit cannot be amended or its history rewritten, so rejecting a ticket for its commit message asked for a fix that cannot be made.

## 2026-11-01: Implement records its rules check, and review rejects a ticket without one

**What changed:** the implement sub-agent of `pb:next` runs the same judgement checks as agent review on its diff and commit message before it commits, fixes every breach and writes `rules-check.md` to `evidence/implementation-N/`: every rule file it checked and whether the code complied. Agent review writes its own `rules-check.md` to `evidence/review-N/` and rejects a ticket whose latest implement pass has no `rules-check.md`, leaves out a rule file that applies or records a breach left unfixed.

**Why:** a ticket failed its first agent review on four rule breaches although the implement sub-agent was told to check the rules, and its evidence held no rules check, so there was no way to tell whether the check ran.

## 2026-10-29: Conflicts are resolved by merging main, and the train merges branches

**What changed:** the `conflicts/` step merges the current main into the ticket's branch and commits the resolved merge, instead of rebasing the branch onto main. `merge-ticket.ts build` merges each ticket's branch onto the train with a merge commit (`git merge --no-ff`), instead of cherry-picking the ticket's commits, and aborts a conflicting merge with `git merge --abort`. Landing is still a fast-forward of main to the train, so main now holds one merge commit per ticket.

**Why:** a rebase rewrites the ticket's history, which the process now bans. Merging main into a branch only adds a commit, but it leaves a merge commit on the branch, and cherry-picking a range holding a merge commit fails, so the train has to merge branches too.

## 2026-10-29: pb:next never stops while there is work, and the failure cap is six

**What changed:** `pb:next` prints a `/goal` for the developer to paste and stops; the loop runs under that goal. It never stops to ask a question or for a decision, and a sub-agent that asks or says it is blocked is sent back to decide or unblock itself, recording the decision in the ticket's History and its commit message. The 50 turn limit on the loop is gone. A ticket now moves to `blocked/` at six failures, not three.

**Why:** a run stopped to ask the developer whether to reword commits, which left work undone. Three failures parked tickets that review rejected for faults earlier reviews had missed.

## 2026-10-29: Environmental failure needs the same error, and implement checks the rules

**What changed:** an environmental failure is now two or more tickets failing the same check with the same error in one run, not the same stage or check. The implement sub-agent of `pb:next` checks every line of its diff against every rule file that applies, and fixes every breach, before it commits. The commit template no longer asks for an imperative subject or a body wrapped at 72 columns.

**Why:** two tickets failed agent review on different rule breaks in their own code, and the run halted as an environmental failure. Agent review checks the rules, so the implement step has to as well. The commit template's wording conflicted with the developer's own commit rules.

## 2026-10-29: Light and dark screenshots only for apps with a light/dark mode setting

**What changed:** screenshots are required in both light and dark mode only when the app has a light/dark mode setting. An app with no such setting is screenshotted once per view, in the mode it shows by default, and agent review does not check which mode a screenshot shows. Changed in `pb:next`, `pb:review`, `pb:add`, `pb:plan:break`, `pb:todo:break`, `docs/process.md`, `handbook.md` and the project template's `docs/rules/testing.md`.

**Why:** an app is not required to have a light/dark mode setting. Graft has none yet, and its Linux build under Xvfb always shows one mode, so two tickets failed because a dark mode screenshot could not be taken.

## 2026-10-24: Bootstrap can follow starter instructions for the kind of project

**What changed:** `pb:bootstrap:new` takes optional starter instructions: a link or path to the instructions an agent follows to start a project of this kind, such as a framework's quick start for agents. When given, bootstrap follows them in the empty `project/` first, then copies the project template into it, merging any file both create and keeping the tool versions the starter pinned. The rest of bootstrap is unchanged.

**Why:** frameworks such as Ziggy ship agent instructions that create a working app from their template, and those expect an empty directory. Running them before the template copy lets bootstrap start a project from them without a separate step or a hand merge afterwards.

## 2026-10-09: Bootstrap pins the project's tools in `mise.toml`

**What changed:** the project template gained a `mise.toml` with an empty `[tools]` table. `pb:bootstrap:new` now asks which tools must be installed to build, run and test the project, finds the latest version of each with `mise latest <tool>`, pins that exact version in `project/mise.toml`, and runs `mise trust && mise install` to confirm the pins install. The `setup.md` questions list the tools from that file instead of asking again.

**Why:** a project that pins its tools builds the same way on every machine and in every worktree, and the pins used to be typed by hand from memory. Asking the tool registry for the latest version removes the guess.

## 2026-10-08: Bootstrap writes a first version of every template doc

**What changed:** `pb:bootstrap:new` no longer stops at filling the starter rules. After copying the templates it interviews the developer about each template doc in order (`CLAUDE.md`, `docs/setup.md`, `docs/development.md`, `docs/architecture.md`, and the three rule files). For each doc it drafts from earlier answers, shows the draft, asks the remaining questions and for examples (including links to similar products, asked for up front as inspiration for the features and structure) (code, commands, links it then reads), and asks whether to update, replace or annotate the draft. No placeholder text is left behind. `templates/project/docs/architecture.md` is new, `templates/project/CLAUDE.md` gained a "What it does" section, and the template documentation rule now names `docs/architecture.md` as a required document instead of `how-it-works.md`.

**Why:** bootstrap had never been used on a real project, and the docs it left behind were templates full of prompts. The developer wanted a good first pass of every doc in place straight after bootstrap, built from the interview, then extended and iterated by hand. The spec and testing manual are still left as stubs.

## 2026-09-24: `pb:next:preview` says what `pb:next` would do

**What changed:** a new skill, `pb:next:preview`, runs the same `next-tickets.ts` report `pb:next` acts on and describes, in `pb:next`'s processing order, what its first turn would do with each ticket. It runs no other command, spawns no sub-agent, and changes nothing. Listed in `docs/process.md`, `pb:help`, `handbook.md` and `index.md`.

**Why:** the developer wanted to see what `pb:next` would do before letting it act. The report already held the answer but as raw JSON, with no skill to read it out. The preview covers the first turn only because later turns depend on outcomes that cannot be known in advance.

## 2026-09-23: Tickets can be locked to platforms

**What changed:** a ticket's `index.md` can carry an optional `**Platforms:**` line listing the platforms it may be worked on (Node's `process.platform` names: `linux`, `darwin`, `win32`). The only filter is entry into `in-progress/`: `next-tickets.ts` leaves a locked `todo/` ticket out of its `todo` list unless this machine's platform is in the list, and a ticket locked elsewhere does not use up the ten-ticket budget. No other queue is filtered. The ticket card in `pb:review` shows `Platforms:` with the list, or `any`. Platforms are set when a ticket is created (`pb:add`, `pb:plan:break`, `pb:todo:break`, `pb:docs` and `pb:debug` ask; a Fix ticket copies its Debug ticket's line) and set or cleared afterwards by the new `pb:platforms` skill through the new `set-platforms.ts` script. Encoded in `scripts/lib/ticket-meta.ts`, `scripts/next-tickets.ts`, `scripts/ticket-card.ts`, `scripts/set-platforms.ts` (plus their tests), the ticket template, those skills, `docs/process.md`, `handbook.md`, `index.md` and `scripts/CLAUDE.md`.

**Why:** some tickets can only be implemented and tested on a particular platform, and the loop picked up any unblocked ticket on whatever machine it ran on. Filtering only at admission keeps the change small: once a ticket is in progress on the right machine, it stays with that machine's run. The developer never edits tickets by hand, so setting and clearing platforms had to go through skills and a script.

## 2026-09-02: A state repo with a remote is pushed, not just committed

**What changed:** `docs/process.md` gained a rule alongside the existing "every significant change is committed" one: check `git -C state remote`, and where it names a remote, follow the commit that ends a piece of work with `git -C state push`. Not every script-level commit inside a run, and a refused push (no network, no upstream, non-fast-forward) is reported to the developer and left alone, never forced and never resolved by rewriting state history. Where there is no remote, committing remains the whole duty and the agent suggests creating one. `handbook.md` says the same in the human's words and links the new README section. `README.md` gained **Moving to a new machine**: the one-off `gh repo create` that gives an existing state repo a remote, then a runnable clone-the-three-repos sequence for a second machine, plus what does not travel (unmerged ticket branches and their worktrees, unpushed merges into `project/`'s local `main`, gitignored files) and the standing warning that `pb:bootstrap:*` must not be run a second time for a project that already exists.

**Why:** asked how to reinstate a project on another computer, I found the playbook and the project repo both cloned cleanly from GitHub and the state repo had no remote at all. Its queues, its review history and every captured screenshot existed on one disk, and because the playbook gitignores `state/`, no other clone of anything carried a copy. The process had been careful about committing state (its history is meant to be an audit log) and silent about the fact that a committed-but-unpushed audit log is one hardware failure from gone. The gap was structural rather than accidental: committing was written into the scripts, so it happened every time, while pushing was written nowhere, so it happened never. The README already warned that remotes are the developer's responsibility, which turned out to be true and insufficient, because nothing then acted on a remote once it existed. Writing the push into the process makes the state repo's survival a property of running the loop instead of something the developer has to remember between sessions.

## 2026-07-19: `pb:review` inspects a ticket in its worktree, never `project/`, and a standing rule against guessing

**What changed:** two coupled changes. **(1) The review's runnable and diff actions are bound to the ticket's worktree.** `ticket-card.ts` now resolves the ticket's worktree (`project/worktrees/<id>`), reads its checked-out HEAD, and confirms that HEAD equals the branch tip the card reports as `Commit`. The card prints a `Worktree (run / launch / diff from HERE, never project/):` line when they match, and a loud `** WARNING **` (no silent thinner card) when the worktree is missing or its HEAD does not match. `pb:review`'s inspect loop gained a mandatory **Preflight** before options 2, 3, 4, 7, 8: use the worktree path as the working directory / `git -C` target, verify HEAD against the card's commit, and **STOP** (never fall back to `project/`) if the worktree is missing or mismatched. Options 2/3/4 now root their setup/start/test commands at the worktree, and re-read "from the repo root" in a testing manual as "from the worktree". Every such command must pin the directory in the command itself as a subshell (`(cd project/worktrees/<id> && <cmd>)`), never a bare command relying on the session cwd, and the printed description must match the issued command's directory character for character. Before running anything, the agent must **announce the location to the developer** ("I will run the app from <path>"), so a wrong path is caught up front rather than by clicking a broken app. "Start it for you" must **verify the launched app is actually rooted in the worktree** (e.g. the serving process's `/proc/<pid>/cwd`) before handing it over, and kill-and-stop rather than hand over an unverified app. Encoded in `scripts/ticket-card.ts` (+ `scripts/ticket-card.test.ts`) and `.claude/commands/pb/review.md`. **(2) A standing anti-guessing rule** was added to `CLAUDE.md`: never state a count, fact, or outcome not verified; say "I don't know" rather than estimate; check a checkable fact before stating it; flag unverified evidence as unverified; and prove you are acting on the thing under review before running/launching/diffing to prove it works.

**Why:** at the human-review gate for `cluster-cache-3` (a refresh-button fix, already human-rejected three times), the developer picked "Start it for you" and I launched `bun run dev` from `project/`, which is on `main`. `main` does not contain the ticket's fix (it lives only in the unmerged worktree `project/worktrees/cluster-cache-3`), so the developer clicked refresh, saw the original bug, and rejected again, this time on code that was never the code under review. The whole purpose of the review gate is to inspect unmerged work, which by definition lives on a branch/worktree, yet nothing in the flow pinned the app to that worktree: the testing manual says "from the repo root" (written for a developer on `main`), the skill reused those commands verbatim, and I ran them without the one check the review exists to perform, that the running code is the ticket's code. The card even carried the commit and the worktree existed; I used neither. Asked afterwards how many times this had happened across sessions, I began to offer an estimate, which is the same failure in another form: stating a number I had not verified. Both faults are the same root, acting on or asserting something without first confirming it is the real thing. The worktree binding makes the wrong-tree launch impossible to do silently (the card names the right tree and the preflight halts on a mismatch); the anti-guessing rule makes "I don't know" the required answer wherever verification is missing.

## 2026-07-17: `pb:review` never asks the developer how they want the screenshots shown

**What changed:** the inspect loop's "Show the screenshots" option now forbids asking the developer anything about how to show them. Picking the option is the whole answer: open every screenshot in the pass, whatever the count. No offering a subset, a "representative sample", light-mode-only, the folder instead of the files, or a menu of those; and no stopping to flag that the count is large. Encoded in `.claude/commands/pb/review.md`.

**Why:** reviewing `timestamp-format-1` (64 screenshots, 16 views x age/local x light/dark), the developer picked option 1 and I asked them how they wanted to see them instead of opening them. The count triggered it: 64 `xdg-open` calls spawn 64 windows, which looked unusable, so I invented a decision and handed it back. But the developer had already decided by picking the option, and the skill already said to list the paths and open them. The question stalled the review at the exact moment they were ready to look, and made them do my job to get what they had just asked for. The general fault is treating an awkward consequence of an instruction as grounds to re-open the instruction. If a screenshot count is genuinely unwieldy, that is a defect in how the pass captures evidence, to raise as its own ticket; it is not a question to put to the developer at the approval gate. The rule is written to bind on the count specifically ("6 or 64, open them all") because the count is what tempted the deviation, and a rule that only says "do not ask" reads as advisory the next time the number is big.

## 2026-07-17: A merge conflict parks an approved ticket in the new `conflicts/` queue instead of counting as a failure and sending it back to `todo/`

**What changed:** a new queue, `conflicts/`, holds an approved ticket whose commits will not cherry-pick onto the current main. Three rules changed with it. **A cherry-pick conflict is no longer a failure**: it is never recorded with `fail-ticket.ts` and counts toward no cap, because main moving under an approved ticket says nothing about that ticket's work. **It never returns to `todo/` or `human-review/`**: `pb:next` drains `conflicts/` **first**, ahead of `merge-queue/`, rebasing and re-verifying each ticket in its existing worktree and returning it straight to `merge-queue/` on the approval the developer already gave. **The rebase is the only change permitted** there; a failed rebase, or a check that then fails on the new main, *is* a failure, but it keeps the ticket in `conflicts/` under the cap (there is nothing to re-implement) and parks it in `blocked/` at three. `conflicts/` shares the ten-ticket in-flight budget with `todo/` and `in-progress/`, since a rebase is implementation work on the same host. No status field was added: the queue a ticket sits in remains its status, and a `conflicts/` directory plus a `status: conflict` field would be two copies of one fact that can disagree. Because a conflict ticket stays in `conflicts/` while it is worked, its queue cannot show whether a sub-agent reached it, so the end-of-turn reconciliation tracks it by **what the parent spawned** rather than by queue: a ticket whose sub-agent returned but which is still in `conflicts/` is an un-recorded failure; one no sub-agent was spawned for is simply re-driven. Encoded in `scripts/lib/move.ts`, `scripts/next-tickets.ts`, `scripts/board-tickets.ts` (plus their tests), `.claude/commands/pb/next.md`, `.claude/commands/pb/board.md`, `.claude/commands/pb/status.md`, `docs/process.md`, `handbook.md`, and `glossary.md`.

**Why:** `resource-search-2` was approved by the developer at `pb:review` (state commit `07b5895`), then conflicted while building a merge train behind two other tickets (`cd4fee8`). The old rule called that a failure: it counted as strike 2, and the ticket went back to `todo/`, the back of the entire loop. Two environmental e2e failures on an overloaded host then took it to strike 3 and into `blocked/`, needing a human to reset its count and re-admit it. Four re-drives later it arrived back in `human-review/` looking like a ticket nobody had ever seen, and the developer re-reviewed work they had already approved — including standing up a 2,000-pod cluster to explore it by hand — before discovering from the state repo's git log that the approval had happened at all. The only substantive change in all of that was the rebase, which the implement stage resolved without difficulty on the first attempt. So the loop threw away a human decision and spent days of machine time re-deriving a change that needed a rebase and nothing else. Routing the conflict to its own queue keeps the approval alive, does the one thing actually required, and never asks the developer to decide the same thing twice. The queue is drained first because every turn main drifts further from an unrebased ticket, making its next rebase worse. The developer chose "always straight to `merge-queue/`" over having agent review judge whether the rebase changed behaviour and route a changed one back for a look: `merge-queue/` is reachable only through their approval, so nothing that can conflict is unapproved, and the extra gate would reintroduce the cost this change exists to remove.

## 2026-07-16: pb:review opens a selected ticket with a concise summary card plus its human-rejection history

**What changed:** when the developer selects a ticket, `pb:review` prints two things before the inspect menu: a list of **every prior human rejection** (oldest first, each with a very brief note on how it was subsequently rectified, or `Human rejections: none.`, read from the ticket's `## History`, human "Human review: REJECTED" entries only, never agent-review rejections), then the ticket's **summary card**. The card (`scripts/ticket-card.ts`) is deliberately short: the ticket's name, a **trimmed Description** (the lead prose of `## Description`, blockquote/todo preamble stripped, cut before any `### ` subsection), **counts** for changed files (`N (code, docs)`) and screenshots (count plus the directory), the latest evidence pass, test results, test plan, commit, the `detail.md`/`evidence/` paths, and the tailored inspect menu. The full lists (every changed file, every screenshot path) are **not** printed; they live behind the inspect menu, opened on demand (option 1 lists and opens the screenshots from the card's screenshots directory; the diff options show the files). The skill drives the card through `ticket-card.ts` everywhere; the earlier mention of `format-ticket-selection.ts --card` in the skill's intro was removed, because that snapshot-backed path rendered a *different* card that silently omitted screenshots entirely. Encoded in `.claude/commands/pb/review.md`, `scripts/ticket-card.ts` + `scripts/ticket-card.test.ts`, `scripts/CLAUDE.md`, `docs/process.md`, and `handbook.md`.

**Why:** two facts most orient the review decision and were not surfaced up front: what the ticket actually is (the menu shows only a truncated one-liner) and whether it has already been human-rejected and sent back (which says a lot about what to scrutinise, and whether the rework addressed the earlier complaint). A ticket like `cluster-cache-3` had been human-rejected once already and reworked; knowing that on selection tells the reviewer exactly what to re-check. But an earlier attempt this same day to instead print the whole card **verbatim** (every changed file, all 64 screenshot paths for a ticket like `timestamp-format-1`) buried the developer in a wall of paths on selection, which is the opposite of helpful at a gate where they are deciding. The resolution is a card that is **complete at a glance but short**: the script owns the data and prints counts, so nothing is silently dropped or LLM-summarised, yet the reviewer is not overwhelmed, and every path is one keystroke away through the inspect menu. (A further improvement noted in the project todo, not done here: store the rejection history as structured data so the script can render it too, instead of the agent reading it out of History prose.)

## 2026-07-15: Each implementation pass must be self-proving, with freshly-captured evidence

**What changed:** the evidence rules now require the **latest** `evidence/implementation-N/` to hold **all** the evidence needed to prove the **entire** change on its own, and every artifact (screenshots especially) to be **captured fresh from that pass's own commit**, never copied or carried forward from an earlier `implementation-N/`. A re-implementation re-captures the whole required set into its own subdir even when its diff is a single line or touches no UI. Agent review judges the latest pass alone (no fallback to earlier passes) and rejects a latest pass whose evidence is incomplete or not freshly captured. Encoded in `.claude/commands/pb/next.md` (the "Verification and Evidence" definition, the UI-screenshots evidence bullet, the implement-step criteria, and a positive self-proving statement the agent-review step enforces), and documented in `docs/process.md` and `handbook.md` (the "one subdir per pass" definitions and the UI-screenshots hard-rejection). These process files apply to every project, so the per-project `docs/rules/testing.md` was deliberately **not** touched. The ticket card (`scripts/ticket-card.ts`) was also **left unchanged**: it already reads only the latest pass, which is now correct because that pass is required to hold all the evidence.

**Why:** `labels-modal-1` reached human review with the ticket card showing no screenshots, even though 24 existed. Its last pass (`implementation-3`) changed one doc line, recaptured nothing, and reused `implementation-2`'s screenshots, so the latest pass had none and agent review (correctly, under the old rule that scoped screenshots to the pass's own diff) passed it. Two fixes were rejected: adding a card fallback to an earlier pass would surface **stale** screenshots taken from a previous version of the code, and searching all passes still can't tell whether the newest screenshots match the current code. The durable fix is to make each pass self-proving and its evidence freshly captured, so the card can read the latest pass as the single source of truth with no fallback and no staleness. Recapture is cheap; a pass resting on a prior version's proof is not proof.

## 2026-07-14: The sandbox VM is set up and started by scripts, not by hand

**What changed:** two new bash scripts replace the hand-run command sequence for the sandbox VM. `scripts/setup-host.sh` is one-time per host: it installs Multipass and `nfs-kernel-server` and enables and persists IP forwarding. `scripts/vm.sh` is per session: it creates the VM (named after the repo directory) or starts it if stopped, exports the repo over NFS, mounts it in the VM at `/home/ubuntu/<repo>`, and opens a shell there; it also takes `up`, `shell`, `stop`, and `status`, and is tunable with `PB_VM_*` environment variables. On a VM's first launch it runs the existing `install-prereqs.sh` inside it, so a fresh machine goes from nothing to a working VM with two commands. Neither script is specific to a project: everything derives from the repo directory the script sits in. The Host + VM section of `handbook.md` (plus `README.md`, `index.md`, `scripts/CLAUDE.md`) now documents the two commands instead of the manual steps.

**Why:** starting the VM was a copy-and-paste ritual on every host reboot: start the VM, read its new IP, edit `/etc/exports` to match, re-export, shell in, re-mount. Every step of it is mechanical and every step of it was a chance to get a stale IP and a dead mount. Two decisions make the scripted version cheap to re-run: the NFS export is granted to the Multipass **bridge subnet** rather than to the VM's IP (the IP changes on every restart, the subnet does not), so `/etc/exports` is written once per repo and every later run needs no host sudo at all; and every step checks before it acts, so the common case (VM already up, already mounted) does nothing and just opens the shell. NFS rather than `multipass mount` because the loop is disk-heavy and Multipass's own mounts are several times slower (NFS 1,700 MB/s vs SSHFS 623 MB/s vs virtio-fs 195 MB/s on the machine this was measured on).

## 2026-07-10: Ticket IDs are allocated by tooling, not by hand

**What changed:** ticket IDs are now minted with `scripts/next-id.ts <prefix>`, which scans **every** queue (todo, in-progress, agent-review, human-review, merge-queue, done, backlog, blocked, aborted) and returns the next free `{prefix}-{n}` (or `{prefix}-d{n}` with `--debug`). `next-id.ts --check <id>` reports whether an explicit ID is free and exits non-zero if taken. The four ID-minting skills (`pb:add`, `pb:plan:break`, `pb:todo:break`, `pb:debug`) now call it instead of numbering by eye, and for a batch under one prefix they take the starting number once and count up locally. Fixed the misleading `pb:todo:break` example that reused `-1` IDs for features already in `done/`. The pure allocation helpers live in `next-id.ts` itself (exported, unit-tested in `next-id.test.ts`), not in `lib/`, because only that one script imports them. Added `smoke-next-id.sh` and wired it into `bun run smoke`. Also renumbered five already-created `todo/` tickets that collided with `done/`: `all-resources-1`→`-2`, `clickable-resource-rows-2`→`-3`, `cluster-cache-1`→`-2`, `live-logs-1`→`live-logs-4`, `performance-tabs-1`→`-9`, and updated the prose cross-references in `hpa-dashboard-1`, `clickable-resource-rows-1`, `live-logs-2`, `live-logs-3` to match.

**Why:** `pb:todo:break` restarted each feature's counter at 1, so a feature whose earlier tickets had already reached `done/` minted IDs that already existed there (five collisions in one run). A ticket's ID identifies it for its whole life; the queue is only its state. Uniqueness must not depend on the agent remembering to scan `done/` (it didn't) — a deterministic script that scans all queues is the guarantee, and `move()` already refuses an ambiguous or destination-colliding ID, so a stray collision now fails loudly at creation via `--check` rather than jamming the pipeline later.

## 2026-07-02: Rely on native relative-path worktrees (git >= 2.48)

**What changed:** the playbook no longer relativizes worktree link files by hand; it requires git >= 2.48 and lets git write them relative. Removed `scripts/lib/relative-worktree.ts` (`computeRelativeLinks`/`relativizeWorktree`) and the one-shot `scripts/repair-worktrees.ts`, plus their tests and `smoke-repair-worktrees.sh`. `setup-ticket.ts` and `merge-ticket.ts` now create worktrees with `git worktree add --relative-paths`, so both link files (the worktree's own `.git` and the admin back-link) are relative and survive a shared (NFS) repo mounted at different paths — previously only the worktree's `.git` was relativized and the admin back-link was kept absolute because git 2.43 required it. Added `scripts/lib/git-version.ts` (`assertGitVersion()` over `MIN_GIT_VERSION` 2.48.0, with pure `parseGitVersion`/`meetsMinimum` helpers); every CLI that touches worktrees (`setup-ticket`, `merge-ticket`, `reset-loop`, `conclude-debug`) asserts it in `main()` and fails fast on older git. `install-prereqs.sh` now installs the latest git (git-core PPA) and verifies the minimum. Also fixed the **abort** path in `pb:review`: aborting a ticket now always tears down its worktree and branch (the work is abandoned, so leaving them just orphans them); previously abort only moved the ticket to `aborted/`, which is how an orphaned `worktrees/<id>` branch was left behind. Updated smoke assertions (both link files now relative), `scripts/package.json`, `scripts/CLAUDE.md`, `README.md`, and `docs/process.md`.

**Why:** the hand-rolled relativization existed only because the installed git (2.43) predated native relative-path worktrees and its `worktree remove`/`list` rejected a relative admin back-link. git 2.48 makes relative worktrees a first-class feature, so the workaround (and its keep-the-back-link-absolute caveat) is dead weight. Requiring 2.48 and failing fast is simpler and more correct than carrying migration/repair code for a limitation that no longer applies. The abort teardown fix closes the last worktree/branch leak: merge and Debug conclusion already delete the branch, but abort did not.

## 2026-07-01: Debug tickets close their worktree on conclusion

**What changed:** a concluded Debug ticket now closes its worktree. Previously worktree teardown lived only on the merge path (`merge-ticket land`), which iterates the tickets it merges — so a ticket reaching `done/` any other way kept its worktree forever. A Debug ticket is exactly that case: agent-review sends it straight to `done/` (spawning a Fix ticket) without ever going through the merge train, so its `project/worktrees/<id>` was orphaned. Added `scripts/conclude-debug.ts <id>` (move to `done/` + close the worktree, committing the move) and extracted the shared piece both callers use: `lib/conclude-ticket.ts` `concludeTicket()` (move-to-`done/`-and-close-worktree, teardown best-effort) over `lib/worktree-teardown.ts` `removeWorktreeAndBranch()` (extracted from `merge-ticket.ts`). `merge-ticket land` now concludes each ticket through `concludeTicket()` and only separately tears down the throwaway train worktree; the old `cleanupTrain` is gone. The `pb:next` and `pb:debug` skills now conclude a proven Debug ticket with `conclude-debug.ts`, never `move.ts`. Edited: `scripts/merge-ticket.ts`, `scripts/conclude-debug.ts` (new), `scripts/lib/conclude-ticket.ts` (new), `scripts/lib/worktree-teardown.ts` (new), their tests, `scripts/smoke-conclude-debug.sh` (new), `scripts/package.json`, `scripts/CLAUDE.md`, and the `pb:next`, `pb:debug` skills.

**Why:** worktree teardown was coupled to *how* a ticket reached `done/` (the merge path) rather than to the ticket concluding, so the one terminal path that skips merge leaked a worktree every time. Giving Debug conclusion its own script, sharing the exact move-and-close step with merge, closes the leak at the point a Debug ticket concludes and keeps the two conclusion paths identical. (`move.ts` was deliberately **not** made to tear down worktrees: its job is a pure state-repo directory move, and reaching into the project repo from every move was the wrong home.)

## 2026-07-01: No docs are required in the project repo

**What changed:** the process no longer mandates any documents in `project/`. Previously the project repo "must contain" `CLAUDE.md`, `docs/spec/`, `docs/testing-manual/`, `docs/rules/`, and `docs/roadmap.md`, and bootstrap treated each missing one as a gap to fill. Now none are required: whatever docs and rules a project keeps are respected and kept current with the code, and the doc-driven-or-code-driven, fan-out-to-the-rest principle applies to whatever documentation exists. The spec/testing-manual convention (spec as source of truth, manual mirrors it, conflicts resolve in the spec's favour) is retained only *where a project keeps a spec*. Bootstrap changed accordingly: `pb:bootstrap:existing` now **assumes the project's documentation is already complete**, so it no longer analyses for or reports missing docs and queues no doc work (the only ticket it may create is one to get a failing test suite green); `pb:bootstrap:new` seeds only the starter rule set from the interview and no longer writes a spec or testing manual upfront or asks the developer which docs to adopt. Neither skill ever asks the developer to adopt a doc set. Rules in `project/CLAUDE.md` or `project/docs/rules/` are still respected and enforced by agent-review when present, but are not required. Edited: `docs/process.md`, `index.md`, `README.md`, `CLAUDE.md`, `handbook.md`, and the `pb:bootstrap:new`, `pb:bootstrap:existing`, `pb:next`, `pb:review`, `pb:todo:break`, `pb:customize`, `pb:help` skills. Templates under `templates/project/` were left as-is: the template may still ship a spec, testing manual, and rule set as an opinionated starting point.

**Why:** to decouple the Playbook from any particular project layout, so bootstrapping `project/` does not force a fixed doc set on projects that do not want one. The value (keeping docs in sync with code, either direction) is preserved without prescribing which docs must exist.

## 2026-06-25 — Removed `current-state.md`

**What the file did:** `current-state.md` was a per-project, human-readable summary that sat on top of the ticket queues at `state/current-state.md`. It had a top `⚠ Needs your action` section (blocks, broken main, environmental/setup failures, awaiting-review, run-halt and session-interrupt notes) and a `Progress` section (in-flight and recently completed tickets). It was a *derived* view: the queues were always the source of truth, and the parent agent maintained the file by hand on every queue change, committing it via `commit-state.ts`.

**Why it was removed:** the developer did not use it; the AI did not need it (the queues are the source of truth and `/pb:status` regenerates the same view live); maintaining it added a read/edit/commit to nearly every skill on every queue change, slowing the agent; and its single-committer rule (a shared-file write would race parallel sub-agents) blocked multiple AIs from using one state repo at once. Its only non-derived content (the systemic-failure-halt and session-interrupt banners) is now surfaced transiently in chat; the queues remain the durable record.
