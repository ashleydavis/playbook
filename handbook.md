# Handbook

The full, human-facing reference for the semi-autonomous AI development process: how it works and how to use it. The concise version Claude reads at session start is [docs/process.md](docs/process.md); the orientation map of what lives where is [index.md](index.md).

It uses a work queue as the central source of truth, a set of Claude skills to drive each stage, and three repos: a playbook that holds the process and skills, and nested repos for the project (the project repo) and tracking the state of the process (the state repo).

## Glossary

The definitions of the terms used throughout this handbook live in [glossary.md](glossary.md).

## The loop at a glance

The developer plans the work, Claude builds, tests and rules-checks it, the developer reviews and approves or rejects.

```mermaid
%%{init: {'themeVariables': {'lineColor': '#ffffff'}, 'themeCSS': '.edgeLabel p { padding: 4px 8px; }'}}%%
flowchart LR
    DEV["Developer:<br/>plan / add work"] --> Q[("Work queue")]
    Q --> AI["Claude:<br/>dev, test, rules check, commit"]
    AI --> REV{"Developer:<br/>review each (review loop),<br/>test, read"}
    REV -->|approve| DONE(["merged"])
    REV -->|reject, with notes| Q
    linkStyle default stroke:#ffffff,stroke-width:2px
```

_This diagram is designed to be viewed in dark mode._

## The Human in the Loop

This process is semi-autonomous, not autonomous. Claude does the labour (planning detail, implementation, tests, documentation, and automated rules checks), but a person stays in control at the points that matter: what gets built, and whether the result is good enough to keep. The aim is to take the mechanical work off the developer while never letting unreviewed code reach `main`.

The developer is in the loop at the two ends of the pipeline, and out of it in the middle:

- **In the loop, at the start (deciding what to build).** Work enters the queue only when the developer puts it there, through `/pb:plan:break`, `/pb:todo:break`, `/pb:add`, `/pb:docs`, and `/pb:customize`. The developer sets the spec, the acceptance criteria, and the rules the work is judged against. Every decision about a ticket is made here, before it lands in a queue.
- **Out of the loop, in the middle (the autonomous run).** `/pb:next` takes unblocked work from `todo/` all the way to `human-review/` without asking for input: implementing, testing, and checking the rules on every ticket. The developer can watch progress via `/pb:status`, but nothing requires them to.
- **In the loop, on the side (bugs found along the way).** Agents file the bugs they find in `issues/`. None is worked on until the developer approves it in `/pb:issue:review`.
- **In the loop, at the end (the approval gate).** `human-review/` is the one place a person approves or rejects the work. The review never asks for a decision about the ticket's content. In `/pb:review` the developer reads the diff and the captured evidence and approves (it merges), rejects with notes (it returns to `todo/` for rework), or skips. Nothing merges without that explicit yes.

Two other moments need a human and only a human: a broken environment and a broken `main` are handed back for the developer to fix. Everywhere else the process runs itself. The in-progress stages exist so the developer's review time is spent only on work that has already passed the tests and the rules check.

## Setup

Clone the playbook for each project you want to work on. 

Launch Claude Code from the root of the playbook repo.

> **Permissions warning.** The committed `.claude/settings.json` sets `bypassPermissions`, so Claude Code runs with permission prompts **off** wherever the playbook repo is launched, including your own host. Run it inside the sandbox VM (see Maximising Autonomy > Sandbox VM) so the blast radius is the VM, not your machine.

### Forking (optional)

The playbook is meant to be customised. To tune the skills, rules, and templates to your needs and keep your changes, fork it first and clone your fork instead of this repo wherever the variants below say to clone. If you just want to try it, skip this and clone the playbook directly.

### Host only

Try the playbook on your development computer:

1. Clone the playbook (or your fork, if you made one). 
2. Launch Claude Code from the playbook repo root to start your development session. (Prerequisites `git` (>= 2.48, for native relative-path worktrees), `bun`, and Claude Code are assumed already installed on the host. `scripts/install-prereqs.sh` installs the latest git on a VM.)

### Host + VM

For autonomous runs. The VM contains the blast radius so `/pb:next` works unattended. Repos live on the host and are shared into the VM (see Maximising Autonomy > Sandbox VM).

Two scripts do the work. Both are idempotent, so re-running either is safe. **Both are only tested on Ubuntu** (an Ubuntu host running an Ubuntu VM): they assume snap, apt, systemd, `/etc/exports`, and the Multipass bridge. On another host OS, treat them as a description of the steps rather than something to run, and set the VM up by hand.

1. On the host, clone the playbook (or your fork, if you made one).
2. On the host, run `bash scripts/setup-host.sh`. **Once per machine.** Installs Multipass and an NFS server, and turns on IP forwarding (Multipass routes the VM's traffic through the host, and the kernel default is off, which is the usual reason a VM has no internet).
3. On the host, run `bash scripts/vm.sh`. **Every session.** It creates the VM if it does not exist (naming it after the repo directory), starts it if it is stopped, shares the repo from the host over NFS, mounts it in the VM at `/home/ubuntu/<repo>`, and opens a shell there. On the VM's first launch it also runs `scripts/install-prereqs.sh` inside it to install `git`, `bun`, and Claude Code.
4. In the VM, set up git so the loop can commit (see [Git setup in the VM](#git-setup-in-the-vm) below).
5. In the VM, install whatever the project itself needs to build, test, and run.
6. In the VM, launch Claude Code from the repo root (the shell `vm.sh` opens already starts there), and authenticate it with your account.

`vm.sh` takes a command: no argument brings the VM up and opens a shell in it; `up` brings it up and stays on the host; `shell` opens a shell; `stop` shuts the VM down; `status` prints the VM state, its IP, the export, and the mount. Size and naming are overridable with environment variables (`PB_VM_NAME`, `PB_VM_CPUS`, `PB_VM_MEMORY`, `PB_VM_DISK`, and others, listed at the top of the script).

#### Why NFS, and why it needs no sudo after the first run

The repo is shared into the VM over NFS rather than with `multipass mount`. Multipass's own mounts are far slower, and the loop is disk-heavy (worktrees, installs, test runs). Measured write speed on one machine: host 3,200 MB/s, NFS 1,700 MB/s, SSHFS (the Multipass default) 623 MB/s, virtio-fs 195 MB/s.

The NFS export is granted to the whole Multipass bridge subnet, not to a single VM IP. The VM's IP changes whenever it restarts; the subnet does not. So `/etc/exports` is written once, on the first `vm.sh` run for a repo (the only step that asks for the host's `sudo` password), and every run after that needs no host sudo at all: the export is already correct, and mounting inside the VM uses the VM's own passwordless sudo.

#### Git setup in the VM

The VM has its own git config, separate from the host even though the repo files are shared. The autonomous loop commits to the project and state repos, so give git a commit identity once inside the VM:

```bash
git config --global user.name "Your Name"
git config --global user.email "you@example.com"
```

## Configuration

Global settings for the process live in [config.md](config.md) at the playbook root. Claude reads the file at session start, and `scripts/next-tickets.ts` reads it on every run.

Change a setting by editing its Value cell in the settings table. The table lists every setting and what it controls. `Max parallel jobs` is the most tickets `/pb:next` keeps in flight at once, and the most sub-agents it runs at the same time. It is a whole number of at least 1, and the report stops with an error naming the file when the value cannot be used.

## Project Bootstrap

Run the bootstrap once per project, on the host or in the VM. A project that has already been bootstrapped skips this entirely; open it and go straight to the loop with `/pb:status`.

### Greenfield Project (`/pb:bootstrap:new`)

Interviews the developer, then scaffolds both per-project repos from the playbook templates, then writes each template doc in turn (`CLAUDE.md`, setup, development, architecture, and the rules) from the interview answers. Every one has a good first version when bootstrap ends, ready for the developer to extend. Leaves you with empty queues, ready to run the loop. Full steps are in the [skill](.claude/commands/pb/bootstrap/new.md).

### Existing Project (`/pb:bootstrap:existing`)

Interviews the developer, clones the project into `project/` and creates the state repo at `state/`, then confirms the test baseline is green. It **assumes the project's documentation is already complete**: it does not analyse for or report missing docs and queues no doc work; the only ticket it may create is one to get a failing suite green (a dependency of future feature work). Full steps are in the [skill](.claude/commands/pb/bootstrap/existing.md).

## Running a Session

Start Claude Code and check where the project stands, then pick a skill. There are two ways to run the process:

- **Host only:** every skill runs on the developer's computer. The simplest way to try it; you answer Claude's permission prompts as they come.
- **Host + VM:** interactive skills (planning, documentation, review, running tests, exploring the UI) run on the developer's computer; skills that spawn sub-agents (`/pb:next`) run in the VM, where permissions are off so Claude works autonomously without stopping to ask.

A typical session (the host/VM labels apply only in host + VM mode; in host only, everything runs on the host):

1. Check where things stand: run `/pb:status` (host) for a summary and a recommended next skill (or `/pb:board` for a bare queue listing).
2. `/pb:plan:break`, `/pb:todo:break`, `/pb:docs`, or `/pb:add` (host) to get work into `todo/`.
3. `/pb:next` (VM) to implement everything unblocked through to human review.
4. `/pb:review` (host) to approve or reject the tickets waiting for you; approved tickets merge.
5. `/pb:issue:review` (host) to decide on the bugs agents found.
6. Back to `/pb:status`, and repeat.

New to the process? Run `/pb:help`.

## The Development Loop

The loop has a simple rhythm: check where things stand, run a skill that prompts you through the substantive work (planning, reviewing, testing, reading docs, exploring the UI, etc.), then repeat. The skill is what gets invoked, but most of the actual work happens outside Claude. The skills and ticket completion criteria keep Claude on the rails.

The ticket queues are the source of truth for where things stand. To see the current state, the developer runs `/pb:status`, which summarises the live queues and recommends a skill to run next (or `/pb:board` for a bare listing). There is no separate file to keep open: the queues are read on demand.

The full pipeline a ticket travels through, from session start to merge:

### Pipeline part 1: work

![Pipeline part 1: work](images/handbook/pipeline-work-and-review.png)

### Issues

An issue is a bug with a working repro case. Approved issues are worked on before anything in `todo/`.

- **You report a bug** with `/pb:issue:add`. Claude finds the repro case, and the issue is approved straight away.
- **An agent finds a bug** outside its own ticket. It files an issue only when it has a working repro case and can describe the bug well enough for a new agent to fix it without asking anything. The issue waits for you.
- **You decide** in `/pb:issue:review`: approve it, reject it with a reason, or send it back with a note. `/pb:next` revises an issue you send back, and it returns for another review. A rejected issue is kept in `aborted/` so the same bug is not filed again.

An approved issue then goes through the same stages as any other ticket, human review included. The full rules are in [docs/issues.md](docs/issues.md).

![Issues](images/handbook/issues.png)

### Pipeline part 2: human review

![Pipeline part 2: human review](images/handbook/pipeline-human-review.png)

### Building tickets in parallel

`/pb:next` picks tickets whose dependencies are done, up to the `Max parallel jobs` setting in [config.md](config.md), and builds them at the same time. Each ticket is built in its own git worktree, and each of its stages is run by a new sub-agent.

- **Which tickets.** A ticket that depends on another waits in `todo/` until that one is merged.
- **One worktree per ticket.** Each ticket's worktree is `project/worktrees/<id>`, on its own branch. The tickets never share a working copy, so they cannot overwrite each other's changes.
- **One sub-agent per stage.** The parent agent does none of the work itself. For each ticket, at each stage (for Work: dev, test, rules check, commit), it starts a new sub-agent whose working directory is that ticket's worktree, so it cannot touch the main project repo by accident. A sub-agent is never reused for a later stage or a re-run: each one starts with none of the earlier stages' conversation and works from what is on disk, the worktree and the ticket's files.
- **No collisions.** Every sub-agent kills any server or watcher it starts before it returns, and the parent removes any it missed at the end of each turn. Changes to the state repo are committed per ticket, with a lock and retry, so parallel sub-agents do not mix up their commits.
- **Merging.** Approved tickets are merged together as one chain, so the post-merge checks run once on the combined result.

![Building tickets in parallel](images/handbook/pipeline-parallel.png)

### The merge train

Approved tickets in `merge-queue/` are landed together as one merge train. It is a chain of the tickets' own branches: `main` => ticket 1's branch => ticket 2's branch => ... => ticket N's branch => `main`. There is no extra worktree or branch.

- **Chaining.** Ticket 1's branch is rebased onto `main`, ticket 2's branch onto ticket 1's, and so on up to ticket N, each in its own worktree.
- **Conflicts.** When a ticket conflicts, the Merge Agent resolves it right there in that ticket's worktree, keeping both sides' behaviour, then carries on. There is no separate queue for conflicts.
- **Checks.** No check runs until the chain is finished. Then the checks run once, on ticket N's branch, which holds every ticket.
- **Red.** The Merge Agent reads the failure, fixes it with a new commit on ticket N's branch and runs the checks again. It never tests the tickets one by one.
- **Green.** `main` fast-forwards to ticket N's branch and the tickets move to `done/`.

This replaces the earlier merge train, which was awkward and did not work well. That one sent conflicted tickets to a separate queue and ran checks on each ticket as well as on the train. The new scheme should mean less work and fewer checks, and a quicker merge.

![The merge train](images/handbook/merge-train.png)

_These diagrams are designed to be viewed in dark mode._

The diagram sources are the `.mmd` files beside the images in `images/handbook/`. After editing one, re-render it with `bash scripts/render-diagrams.sh images/handbook/<name>.mmd` (see [scripts/render-diagrams.md](scripts/render-diagrams.md)).

A ticket never fails: each stage fixes what it finds, and a stage that does not finish runs again. See [When something goes wrong](#when-something-goes-wrong).

No arrow skips the developer: a ticket leaves `human-review/` only by the developer's decision. A merge conflict means main moved, not that the work is wrong, so it is resolved while the merge train stacks it and the ticket stays in `merge-queue/` on the approval the developer already gave it. It never returns to the work queue (there is nothing to re-implement) and never returns to human review (there is nothing new to decide).

Each stage is driven by a skill; see [Skills](#skills) for what each one does.

## When something goes wrong

A ticket never fails. It never counts setbacks, never moves backwards on its own and is never parked. This keeps the loop simple: a ticket goes forward until a person decides about it.

**A stage keeps going until it is done.** A failing check is work for the stage to fix, not a reason to stop. A sub-agent that returns without finishing (it timed out, died or gave up) is spawned again for the same stage, starting from the worktree as it is.

**A merge-train problem is fixed on the last ticket's branch.** The merge train chains the approved tickets one after another. When a ticket won't apply because main or an earlier ticket moved under it, `/pb:next` resolves the conflict right there, keeping both sides' behaviour. The checks run once, on the last ticket's branch, and if they fail the failure is fixed on that branch and the checks run again. Main moves only when they pass. Nothing about the developer's approval changes, and the developer is not troubled.

**An environment problem stops the run.** When a worktree setup or dependency install fails, or two or more tickets hit the same error from a shared cause (test fixtures, a contended resource, a broken tool), the environment is broken and no stage can fix it. The loop attempts no workaround, stops launching new work and hands back, leaving every ticket where it sits. It reports `Run halted: environment problem` in chat, naming the check and error, the tickets involved, the suspected cause and the evidence path. The developer fixes the environment and re-runs `/pb:next`, which carries on from where the tickets sit.

**A broken main stops the run.** If a merge lands on main but a check on main then fails, the landed tickets stay done (a merge cannot be undone) and the run stops, because every later ticket builds on main. Fixing main is a new ticket.

**The developer is told in chat.** Every re-run stage, environment problem and broken main is in the `/pb:next` run report, naming the ticket and the one-line reason. `/pb:status` shows the live queues on demand.

### Interruption and resume

An **interruption** is the run being cut off from outside: a session or rate limit, the developer stopping the run, or the agent or machine dying. It is **not** an environment problem and is never recorded: hitting a session limit just means the run ran out of capacity, not that anything is wrong.

When it happens the loop stops launching new work and leaves the queues exactly as they are. The queues are the durable state, so resuming is simply re-running `/pb:next` when the developer chooses: every script is idempotent and the report is the single source of truth, so the run continues from the live queue state, re-driving any ticket the interruption left mid-stage (a fresh evidence pass). This is the one case where `/pb:next` is re-run before the developer has unblocked anything: an interrupted run is resumed, not restarted.

## Repository Structure

Three repos: the generic playbook (cloned once per project) plus the two per-project repos nested inside it. The split keeps everything generic (the process, the skills, reusable templates and scripts) in the playbook, while everything project-specific (the code, the queues, the current state, the rules for contributing to the project) stays scoped to its project.

### Playbook

Clone this repo once for each project you are working on. Clone it wherever you like: the project and state repos nest inside it, and Claude Code is launched from the repo root. It is a normal git repo, so you fork or clone it and customise the process, skills, and templates to your own needs.

```bash
playbook/
  CLAUDE.md           # Standing instructions, loaded when Claude Code launches from here.
  README.md
  handbook.md         # This handbook. The full process described for humans.
  docs/
    process.md        # The concise process to read by the AI.
    output-format.md  # How skills present output.
    ticket-selection.md  # Shared ticket selection menu.
  index.md            # Orientation map: what lives where across the three repos.
  .claude/            # Claude Code config: commands/pb/ (the skills) and settings.json (permissions off).
  templates/          # Various templates for creating repos and files.
  scripts/            # install-prereqs.sh (install git/bun/Claude Code) and move.ts (move a ticket between queues).
  project/            # The project repo (created by bootstrap).
  state/              # The state repo (created by bootstrap).
```

See the playbook [README.md](README.md) for the full file-by-file layout.

### Project Repo

The actual project code. Whatever app you are building!

The project repo is fully self-contained: nothing in it (code, docs, rules, or templates) references, connects to, or relates to anything outside the project. It knows nothing of the playbook or the state repo. The project repo itself is an ordinary project; it simply happens to be developed through this process.

The layout of code, tests, and project-specific docs is up to the developer and not prescribed. Want test-first, good for you. Want test-last, that's great too. You do you. 

The process requires no particular documents. A project may keep a `CLAUDE.md` at the root, a spec (`docs/spec/`), a testing manual (`docs/testing-manual/`), rules (`docs/rules/`), a `docs/roadmap.md`, and other guides, but none are mandatory; whatever docs and rules the project keeps are respected and kept current with the code. Everything else (where source lives, how tests are organised, what docs exist) is the developer's call.

Here is an example layout:

```bash
project/
  CLAUDE.md
  src/
    test/           # Unit tests (co-located with source)
  scripts/          # Project-specific auxiliary scripts
  smoke/            # Smoke test scripts
  e2e/              # Playwright end-to-end tests
  docs/
    spec/           # The spec for the app.
      README.md
      index.md
      <feature>/    # One subdirectory per feature (nested for sub-features)
        index.md
        detail.md   # Full spec for this feature
    testing-manual/ # Step-by-step manual testing guide (mirrors spec layout)
      README.md
      index.md
      <feature>/
        index.md
        detail.md   # Full manual test steps for this feature
    roadmap.md      # Upcoming ideas that feed the work queue
    how-it-works.md # Architectural overview (derived from spec)
    user-guide.md   # User-facing guide (derived from spec)
    rules/          # The rules to contribute to this repo.
      README.md
      coding-style.md
      testing.md
      documentation.md # Required docs and documentation rules
```

### State Repo

Manages the project's state, so both the developer and Claude know what is happening, what is going to happen, and what has happened. Lives outside the project repo so it stays consistent across worktrees.

```bash
state/
  tickets/
    issues/           # Bugs with a repro case (approved ones are worked before todo/)
    todo/             # Pending tickets (pb:next picks by priority then ID)
    backlog/          # Captured for later (not a pipeline stage; promote to todo/)
    in-progress/      # Tickets currently being implemented
    human-review/     # Tickets awaiting developer review
    merge-queue/      # Approved tickets waiting to merge
    done/             # Completed tickets
    aborted/          # Issues the developer rejected (terminal; not a pipeline stage)
```

Each queue holds one directory per ticket, named by the ticket's ID. The directory travels between queues as a unit, so the ticket and its evidence always stay together and lands in together in `done/<id>/`.

**Upgrading:** state repos bootstrapped before `backlog/` existed should create `state/tickets/backlog/` (with `.gitkeep` if empty) and commit. Existing tickets need no `**Priority:**` line; they default to `100`. `state/tickets/issues/` is created when the first issue is filed. Add `.pb-issue-review-snapshot.json` to the state repo's `.gitignore`.

```bash
todo/
  <id>/         # Named by the ticket's ID
    index.md    # Brief: ID, type, depends-on, one-line description.
    detail.md   # The full ticket.
    evidence/   # Proof, one subdir per pass (see Verification and Evidence)
      implementation-1/
```

### Pushing code is your responsibility

Bootstrap scaffolds `project/` and `state/` as local git repos only. It does **not** create GitHub repositories or push anything. Create a remote for each yourself and push periodically (the state repo too, so your queues are backed up). Playbook will not do this for you.

## Planning

Playbook does not ship a plan-authoring skill. Writing a plan, deciding what to build and capturing it in detail, is done with the planning skills from the global Claude configuration at <https://github.com/ashleydavis/agent-config>. Install that configuration (see its README for setup) so the `/plan:*` commands are available wherever you launch Claude Code. Playbook is designed to work alongside it.

Those skills author and refine a plan and save it as a markdown file under `project/docs/plans/new/`:

- `/plan:create` drafts a plan from an idea after researching the codebase.
- `/plan:check` analyses a plan for problems; `/plan:fix` resolves them.
- `/plan:simp` checks for overengineering and proposes simplifications.
- `/plan:save` and `/plan:sum` save and summarise the plan.

A plan is a concrete, AI-executable description of a change (an overview, numbered implementation steps, the tests to write, and the checks to verify it), written for Claude to execute rather than for a human to follow. The plan's own steps include updating `docs/spec/` and `docs/testing-manual/` when the change is built, so planning stays connected to the spec: a plan that changes behaviour says so, and the ticket that implements it brings the spec and manual along.

Once a plan exists, `/pb:plan:break` (a Playbook skill, below) turns it into queued, dependency-ordered tickets. The split is deliberate: authoring a plan is a general capability shared across all your projects, so it lives in the global config; turning a plan into tickets is specific to this process, so it is a `pb:` skill.

> **Two "break" skills.** The global config also has a `/plan:break` that splits a plan into step files under `docs/plans/`. That is **not** the same as Playbook's `/pb:plan:break`, which splits a plan into tickets in the state repo's queues. Under this process, use `/pb:plan:break`.

A plan is not the only way work enters the queues. When a project keeps a running todo list (a `todo.md`, `todos.md`, or a Todo section in its `readme.md`), `/pb:todo:break` turns that list into tickets without a plan first. It is the lightweight counterpart to `/pb:plan:break`: a plan is a designed, ordered change broken into dependent slices, whereas a todo list is a pile of independent wants, bugs, and tweaks, so each item becomes its own ticket (independent by default), each ticket's detail is derived from the item plus the affected feature's spec rather than from plan steps, and any item that is really a question for the developer is surfaced rather than ticketed. Use a plan when the change needs designing; use the todo list when the items are already understood.

## Skills

Skills are the `pb:*` slash commands that drive each stage of the process. The developer invokes one and Claude follows its instructions. The set: `/pb:help`, `/pb:status`, `/pb:board`, `/pb:queue`, `/pb:plan:break`, `/pb:todo:break`, `/pb:docs`, `/pb:add`, `/pb:issue:add`, `/pb:issue:review`, `/pb:promote`, `/pb:rank`, `/pb:next`, `/pb:review`, `/pb:debug`, `/pb:customize`, `/pb:reset`, and the one-time `/pb:bootstrap:new` / `/pb:bootstrap:existing`. Each is summarised below by what it is for and what it leaves behind; the full procedure for each lives in its skill file under [.claude/commands/pb/](.claude/commands/pb/), which this section does not restate.

### pb:status

Reads the queues, summarises what was completed, and what is in flight or awaiting review, then recommends the next skill. The usual session-start entry point. See [.claude/commands/pb/status.md](.claude/commands/pb/status.md).

### pb:queue

Lists every ticket in one queue, one line per ticket: the ticket ID, its one-line description and the tickets it depends on. It lists the whole queue, with no display cap. Pass the queue as the argument, for example `/pb:queue todo`. See [.claude/commands/pb/queue.md](.claude/commands/pb/queue.md).

### pb:plan:break

Turns a written plan (in `project/docs/plans/new/`) into dependency-ordered tickets in `state/tickets/todo/` or `backlog/` (the skill asks once per batch). Each ticket's acceptance criteria and test plan are derived from the plan, and the plan's own steps drive the spec and testing-manual updates when the ticket is implemented. Decomposition, not design. See [.claude/commands/pb/plan/break.md](.claude/commands/pb/plan/break.md).

### pb:todo:break

Turns the project's running todo list into tickets in `state/tickets/todo/` or `backlog/` (the skill asks once per batch). Finds the source in the project repo, in order: `todo.md`, then `todos.md`, then a Todo/Todos section in `readme.md`. Each item becomes its own ticket, independent by default, with its acceptance criteria and test plan derived from the item plus the affected feature's spec and testing manual; an item becomes a `Debug` ticket only when its text asks for one, and open questions are surfaced for the developer rather than ticketed. The lightweight counterpart to `pb:plan:break`. See [.claude/commands/pb/todo/break.md](.claude/commands/pb/todo/break.md).

### pb:docs

Writes or updates documentation (spec, testing manual, how-it-works, roadmap), queuing tickets in `todo/` or `backlog/` when the doc changes imply code or test changes. For documentation that is not the design of a new feature (that is planning: write a plan, then `/pb:plan:break`). See [.claude/commands/pb/docs.md](.claude/commands/pb/docs.md).

### pb:add

Creates one structured ticket in `todo/` or `backlog/` for a single, well-understood task. The skill always asks where the ticket should land before creating it. See [.claude/commands/pb/add.md](.claude/commands/pb/add.md).

### pb:issue:add

Files a bug the developer reports in `issues/`, already approved, so `/pb:next` fixes it before `todo/`. Claude finds and runs a repro case first, and files a Debug ticket when it cannot reproduce the bug. See [.claude/commands/pb/issue/add.md](.claude/commands/pb/issue/add.md).

### pb:issue:review

Walks the developer through the issues agents filed. Each one is shown with its repro case and acceptance criteria, and the developer approves it, rejects it, sends it back with a note or skips it. See [.claude/commands/pb/issue/review.md](.claude/commands/pb/issue/review.md).

### pb:promote

Pulls one or more tickets from `backlog/` into `todo/` so `/pb:next` can pick them up. Use when captured work is ready to become a contender. See [.claude/commands/pb/promote.md](.claude/commands/pb/promote.md).

### pb:rank

Sets or changes `**Priority:**` on tickets in `todo/` or `backlog/`. Lower number = sooner admission by `/pb:next` among actionable `todo/` tickets whose dependencies are merged. Priority only orders tickets that are already unblocked; a high-priority ticket still waiting on an unmerged dependency is omitted from `/pb:next`'s report. See [.claude/commands/pb/rank.md](.claude/commands/pb/rank.md).

### pb:platforms

Sets or clears `**Platforms:**` on tickets in `todo/` or `backlog/`. A ticket locked to platforms is admitted to `in-progress/` by `/pb:next` only on a machine running one of them; `any` clears the lock. Platforms can also be set when a ticket is created. See [.claude/commands/pb/platforms.md](.claude/commands/pb/platforms.md).

### pb:next

Drains the queues as far as possible until human input is required. It keeps running turns until forward progress is exhausted, and each turn works the queues it drives in priority order: `merge-queue/` → `issues/` (approved ones) → `todo/` → `in-progress/`. The principle is *finish work nearest to done before starting anything new*: it first starts merging approved tickets as one train (resolving any conflicts on the train and running the checks once on the result), which takes one of the `Max parallel jobs` slots. While the train runs, it picks approved issues and then unblocked `todo/` tickets, up to the `Max parallel jobs` setting into worktrees and runs each through the in-progress stages for its ticket type (for Work, the default: dev, test, rules check, commit), one sub-agent per stage, until the ticket reaches `human-review/`. Each sub-agent runs in the ticket's worktree and advances the ticket only when its ticket completion criteria are met, evidence on disk included. Run it once; it keeps going until forward progress is exhausted, and you don't run it again until the developer unblocks something (e.g. via `/pb:review`). The per-stage criteria text, worktree mechanics and what happens when something goes wrong are in [.claude/commands/pb/next.md](.claude/commands/pb/next.md); each ticket type's stages are in [docs/ticket-types/](docs/ticket-types/).

### pb:next:preview

Says what `/pb:next` would do if run now, without doing any of it. It runs the same report `/pb:next` acts on and describes, queue by queue in the same processing order, which tickets would have main merged in, be merged, reviewed, admitted and implemented. It changes nothing: no moves, no worktrees, no sub-agents, no commits. It covers the first turn only, since later turns depend on how each ticket fares. See [.claude/commands/pb/next/preview.md](.claude/commands/pb/next/preview.md).

### Ticket selection menu

When a skill asks the developer to pick ticket(s) from a numbered list, it follows the shared format in [docs/ticket-selection.md](docs/ticket-selection.md), rendered by `format-ticket-selection.ts`. Two modes: **`pick-many`** (one shot, promote several tickets or `all`) and **`pick-one-loop`** (repeat until stop, used by `/pb:review` and `/pb:issue:review`). In review, ticket numbers are fixed for the whole session even as tickets are checked off, so the developer can rely on them. The per-ticket **inspect loop** in `/pb:review` is separate: it is an action menu, not ticket selection.

### pb:review

The human approval gate. Walks the developer through each ticket in `human-review/` (diff, captured evidence, tests, UI/CLI, docs), transcribes their notes to the right place, then moves the ticket to `merge-queue/` on approval or back to `todo/` on rejection (rejection requires a note). The developer can also **abort** a ticket (`ab`): the work is abandoned, and the ticket, its worktree and its branch are deleted. A skipped ticket stays in `human-review/` for later. See [.claude/commands/pb/review.md](.claude/commands/pb/review.md).

**The review loop.** The developer is not marched through the tickets in a fixed order. Instead `/pb:review` runs a loop: it prints the reviewable tickets **numbered from 1** and asks "Which ticket do you want to review?". The developer selects one by **number or name**, is walked through it, and resolves it (approve, reject, skip, or abort). Then the same numbered list and question come back, with the resolved ticket gone (a skipped one stays, so it reappears). The loop repeats until the developer stops (`q`/`quit`/`stop`) or no reviewable tickets remain. This lets the developer choose what to review first and stop whenever they like, rather than being forced through every ticket in queue order.

**Opening on a selected ticket.** As soon as a ticket is selected, `/pb:review` prints a list of the ticket's **prior human rejections** (oldest first, each with a very brief note on how it was subsequently rectified, or "none"), then the ticket's **summary card**: its name, description, changed-file, screenshot and video **counts** (not the full lists), latest evidence pass, test results, commit, and its tailored inspect menu. The human-rejection list comes from the ticket's History; the rest is the card. The card is deliberately short so the developer is not buried in a wall of paths on selection; the full detail (every changed file, every screenshot) is one inspect-menu pick away, opened on demand. The inspect menu at the end of the card is the action prompt.

**The inspect loop (a loop within the loop).** Walking through the currently selected ticket is itself a loop. `/pb:review` prints a numbered **inspect menu** of ways to examine the work and the developer picks them **in any order, one at a time**:

1. Show the screenshots
2. Show the video
3. Run it by hand (Claude shows you how)
4. Start it for you (Claude launches the app, you explore it)
5. Run the automated tests
6. Show the doc changes (Claude shows you the diff)
7. Read the docs yourself (Claude points you to them)
8. Show the code diff (Claude shows you the diff)
9. View the code diff yourself (Claude shows you how)

For each pick Claude either **shows the developer how** to do it themselves (e.g. naming the testing-manual commands to run the app by hand, the doc files to read, or the `git show` command to view the diff), or **does it for them** (opening the comparison page of before and after screenshots, playing the video, starting the app, running the tests, showing a diff), printing a one-line description of what it will do first. When Claude starts the app it only launches it and says what to look at: it does not drive or navigate, and the developer closes it themselves. Then it reprints the menu and waits. The menu is tailored per ticket: a non-UI ticket has no screenshots, so option 1 is dropped and the rest move up, and so on. "Show the video" always stays. A ticket with no animation or interactive element has no video, so the option is struck out. Picking it gives you the reason. The developer leaves the inspect loop only by resolving the ticket. So the review loop (select a ticket) contains the inspect loop (examine that ticket).

#### Commands

The developer drives both loops with these commands. Each has a short alias and a full-word form; both are accepted.

| Command | Aliases | When | Does |
|---|---|---|---|
| Select | `<number>`, `<ticket name>` | At the ticket list | Selects the ticket to review (e.g. `1`, or `search-3`). |
| Inspect | `<number>` | At the inspect menu | Runs that menu option; Claude shows you how or does it for you, then reprints the menu. |
| Approve | `a`, `approve` | In a ticket | Approves the ticket; it moves to `merge-queue/`. |
| Reject | `r`, `reject` | In a ticket | Rejects with notes (a note is required); it returns to `todo/`. |
| Skip | `s`, `skip` | In a ticket | Leaves the ticket in `human-review/` for later; no note needed. |
| Abort | `ab`, `abort` | In a ticket | Kills the ticket; deletes the ticket, its worktree and its branch. |
| Stop | `q`, `quit`, `stop` | At the ticket list | Ends the review loop. |

#### The review and inspect loops

```mermaid
%%{init: {'themeVariables': {'lineColor': '#ffffff'}, 'themeCSS': '.edgeLabel p { padding: 4px 8px; }'}}%%
flowchart TD
    LIST["List tickets in human-review/"]
    LIST -->|"stop / list empty"| END(["End review"])
    LIST -->|"select a ticket"| MENU["Inspect menu (per ticket):<br/>screenshots · video · run · tests · docs · diff"]
    MENU -->|"select an option"| DO["Show how, or do it<br/>(describe first), then reprint menu"]
    DO --> MENU
    MENU -->|"resolve"| RESOLVE{"Resolve"}
    RESOLVE -->|"approve"| MQ[("merge-queue/")]
    RESOLVE -->|"reject + notes"| TODO[("todo/ or issues/")]
    RESOLVE -->|"abort"| ABORT(["Ticket, worktree and branch deleted"])
    RESOLVE -->|"next ticket (skip stays in human-review/)"| LIST
    linkStyle default stroke:#ffffff,stroke-width:2px
```

_This diagram is designed to be viewed in dark mode._

### pb:debug

The path for "something is broken, find out why." The rule is **no fix without a proven root cause first.** Debugging and fixing are split into two tickets so each is reviewed on its own: a **Debug** ticket proves the root cause (in a throwaway worktree, no commits), and on review it spawns a **Fix** ticket that flows through the pipeline normally. If the developer already knows the fix, they skip this and use `/pb:add`. The investigation method, acceptance criteria, and how the two pipeline stages behave for Debug/Fix tickets are in [.claude/commands/pb/debug.md](.claude/commands/pb/debug.md).

### pb:customize

Tunes the project's enforced rule set in `project/docs/rules/` via an interview (coding style, required documents, testing rules, process rules). Because the rules check stage reads the whole directory, anything captured here is enforced on every ticket from then on. See [.claude/commands/pb/customize.md](.claude/commands/pb/customize.md).

## Templates

Templates to create repos, files and other content live under [templates/](templates/).

```bash
templates/
  project/         # Project repo scaffold. Copied by pb:bootstrap:new.
  state/           # State repo scaffold. Copied by pb:bootstrap:*.
  feature-template/     # A feature's index.md + detail.md shape. Copied when a feature spec is authored.
  ticket-template/   # A ticket's index.md + detail.md shape. Copied by pb:add.
  commit-template/      # Commit message format. Copied and filled out when making a commit.
```

## Spec Format

Paths in this section are relative to the project repo root.

The spec lives in `docs/spec/`. It is the central source of truth for how the app works. Each feature gets its own subdirectory, and features within features become nested subdirectories.

```bash
docs/spec/
  README.md
  index.md          # Central index
  <feature>/
    index.md        # Lightweight: id, brief description, list of sub-features
    detail.md       # Full spec for this feature
    <sub-feature>/  # Nested the same way, no depth limit
      index.md
      detail.md
```

- Each feature directory contains two files. `index.md` is the lightweight surface: ID, brief description, and a list of any sub-features. `detail.md` is the full spec for that feature (overview, behaviour, acceptance criteria, open questions).
- Sub-features follow the same pattern recursively. There is no depth limit.
- The split lets tooling enumerate features and IDs by reading only `index.md` files. The heavier `detail.md` is loaded only when the full spec is actually needed.

The conventions, ID rules, and templates for these files ship as the project template in [templates/project/docs/spec/](templates/project/docs/spec/) (its `README.md` and `CLAUDE.md`); bootstrap copies them into a new project. Per-feature `index.md`/`detail.md` files are created per project when a feature spec is authored, not shipped as static content; their shape is in [templates/feature-template/](templates/feature-template/) (`index.md` and `detail.md`).

### Feature Format

A feature is a directory of two files: `index.md` (the lightweight surface) and `detail.md` (the full spec). The `index.md` declares the feature's ID, its status fields, a brief description, and a list of sub-features.

#### Feature ID

A feature's ID is declared in the `**ID:**` field of its `index.md`. The ID in the file is the source of truth, not the directory path or the filename.

Rules for IDs:
- An ID is a flat kebab-case token. It never contains slashes, even for nested sub-features.
- IDs are globally unique across the spec. A sub-feature does not inherit its parent's ID; it picks its own (e.g. `<sub-feature>`, or `<parent>-<sub-feature>` if a flat name would clash).
- The same applies to any other indexable ticket (tickets, etc.): the ID is declared inside the file, not inferred from the path.

Tooling that needs to resolve an ID to a path should read the `**ID:**` field of each `index.md` and build an index, rather than inferring the ID from the directory. The feature ID is how tickets reference features (see Ticket Format).

#### Status fields

Each feature `index.md` declares two status fields that capture orthogonal axes:

- `**Spec:**` is the state of the spec itself. `Draft` means it is still being written or has open questions to settle. `Settled` means the spec is finished and ready to build against.
- `**Implementation:**` is how far the code has caught up. `None` means nothing built yet. `Partial` means some acceptance criteria are met. `Complete` means all acceptance criteria are met. It rolls up the checkboxes in the `detail.md` acceptance criteria.

A `Settled` spec with `Implementation: None` is the canonical "planned." A `Draft` spec with `Implementation: Complete` flags drift: the code has moved ahead of the agreed behaviour. A retired feature uses `Spec: Settled` with a `**Deprecated:** <date or reason>` field added to mark it as on the way out. These fields describe the long-lived state of the feature; ticket state in the queues is separate and describes only the in-flight tasks.

### Rules

- Every feature has a directory containing two files: `index.md` (lightweight: ID, brief description, sub-feature list) and `detail.md` (the full spec).
- A feature's ID is declared in its `index.md` `**ID:**` field. IDs are flat kebab-case tokens and globally unique.
- The spec is the source of truth. Ticket acceptance criteria are derived from the `detail.md`, not invented in the ticket.
- When the spec changes, affected tickets, tests, and the testing manual section are regenerated or updated.
- `docs/spec/index.md` always lists every top-level feature. Each feature's `index.md` lists its direct sub-features.
- Every entry in an index includes the child's `**ID:**`, a brief description, and a link to the child's `index.md`. The full set of IDs and feature summaries can be enumerated by reading only `index.md` files; the heavier `detail.md` is loaded only on demand.

## Testing Manual Format

`docs/testing-manual/` mirrors `docs/spec/` exactly: the same subdirectory layout, the same feature IDs, and an `index.md` in every directory. Where the spec has `detail.md` (the full spec), the testing manual also has `detail.md` (the full manual test steps for that feature). So `docs/spec/<feature>/detail.md` has a matching `docs/testing-manual/<feature>/detail.md`. The top-level `docs/testing-manual/index.md` is the central index of manual test guides.

## Derived Documentation

The spec is the source of truth, but it is concise and structured for tooling. Humans (developers, end users, operators) often need longer-form explanations. Those live as siblings of `docs/spec/` under `docs/`:

- `docs/how-it-works.md`: internal/architectural overview. Key components, data flow, where things live. Derived from the spec.
- `docs/architecture.md` (or whatever the project calls it): the system's structure and the design decisions behind it. Derived from the spec.
- `docs/user-guide.md` (or whatever the project calls it): user-facing documentation showing how to use the app. Derived from the spec's behaviour sections.
- Project-specific docs (tutorials, runbooks, API references, etc.) follow the same pattern.

Derived docs expand on the spec with extra detail; they should not restate it. When the spec changes, the derived docs are regenerated or updated to match. The testing manual under `docs/testing-manual/` is one specific instance of this pattern; the rest are looser-form prose.

### Changes can start anywhere

The spec is the source of truth, but it is not always where work begins. Edits can come in from any surface: the spec, a derived doc, the testing manual, or the code itself. Whichever changes first, the others are brought back into sync. Any conflict resolves in the spec's favour.

This applies on the first iteration as much as on the hundredth:

- **First iteration, docs-first.** Sketch the user-facing guide in prose to find clarity on what the app should do from the user's perspective, then formalise it as the spec. Good when the shape of the feature is unclear and you want to think it through in narrative form.
- **First iteration, spec-first.** Write the spec (behaviour, acceptance criteria) directly, then expand into docs and the testing manual. Good when the behaviour is already clear and you want to pin down the contract before writing prose.
- **Ongoing edits, from anywhere.** Touch the spec, a derived doc, the testing manual, or the code. The AI fans the change out: a spec edit propagates to code, tests, manual, and docs; a doc or testing-manual edit reconciles back into the spec and then out to the rest; a code edit updates the spec and manual to reflect the new behaviour.

`/pb:docs` accepts changes from any entry point and walks through the affected artifacts.

## Ticket Format

Each ticket is a directory named by its ID, sitting directly under a queue (e.g. `state/tickets/todo/<id>/`). The directory holds `index.md` (brief: the ticket's surface) and `detail.md` (the full ticket) and, once any proof is captured, an `evidence/` subdirectory. The queues are flat: ticket directories sit directly under the queue with no nested hierarchy mirroring the spec.

The ticket's ID is declared inside `index.md` in an `**ID:**` field; the directory name mirrors it by convention, but the field is the source of truth. The ID has the form `{feature-id}-{n}`, where `{feature-id}` is the ID declared in the corresponding feature's `index.md` and `n` increments per feature. When the ticket moves between queues (`todo/` to `in-progress/` to `human-review/` etc.), the whole directory moves under the new queue root, carrying its `index.md`, `detail.md`, and `evidence/` with it.

Because the directory name mirrors the ID, listing a queue directory enumerates the IDs of every ticket in that queue without opening any file. This plays the same role for tickets that index files play for features: the full set of IDs is discoverable cheaply.

The ticket's `index.md` is brief: it carries `**ID:**`, `**Type:**`, an optional `**Depends on:**`, an optional `**Platforms:**` list (`linux`, `darwin`, `win32`; a locked ticket enters `in-progress/` only on one of those platforms, and without the line it runs anywhere), an `**Approval:**` on an issue only, and a one-line description (no status field, since the queue the ticket sits in is its status). The ticket's `detail.md` carries the full ticket: Description, Acceptance Criteria, Test Plan, Implementation Notes, Testing Notes, Notes, and History sections. For a Debug ticket, the root-cause write-up lives in `detail.md`. The full shape is in [templates/ticket-template/](templates/ticket-template/) (its `index.md` and `detail.md`).

Rules:
- The work agent must refuse to implement a ticket that is missing acceptance criteria.
- A Test Plan is required, but for tickets with no testable behaviour (pure scaffolding, doc-only changes, dependency bumps, etc.) the Test Plan may be `N/A: <reason>` and must be paired with a Manual Verification section listing the steps the developer will run during human review (look at the file, run the linter, render the doc, etc.). Code never reaches `merge-queue/` without some check, automated or manual.
- `**Type:**` is free-form. Common values are `Feature`, `Tweak`, `Test coverage`, `Doc`, `Scaffolding`, `Refactor`. Projects can add their own. Type picks the ticket's in-progress stages: a type with a file in [docs/ticket-types/](docs/ticket-types/) runs the stages listed there, and any other type, `Fix` included, runs the Work stages. Work is the default type. A `Debug` ticket runs investigate then prove root cause and spawns a `Fix` ticket (see `/pb:debug`).
- Each ticket gets an ID of the form `{feature-id}-{n}`, where `n` increments per feature. Tickets not tied to a feature use a catch-all ID prefix like `chore`, `fix`, `misc` `infra` or whatever you want.
- Where possible, number `n` in order of execution, so a dependent ticket gets a higher number than the tickets it depends on. The number is only a hint at reading order; `**Depends on:**` is what actually gates execution.
- Dependencies reference other ticket IDs. Dependent tickets cannot be started until their dependencies are merged.
- Add a dependency only when the ticket cannot be built or tested without something the other ticket creates, renames, moves or restructures. Changing the same code is never a reason: tickets run in parallel and merge conflicts are resolved on the merge train.
- A human rejection: its feedback is appended to the History section in `detail.md` and the ticket returns to `todo/` for rework, or to `issues/` when it is an issue.

## Commit Format

Every commit follows one template, so history stays uniform and each commit traces back to the ticket that produced it. The subject is `<id>: <summary>`; the body carries the prose, an optional `Acceptance criteria:` list, and `Type:` / `Ticket:` trailers tooling can grep by.

The template lives at [templates/commit-template/commit-template.txt](templates/commit-template/commit-template.txt). The `/pb:next` sub-agents make the commits using this template.

## Seeing where things stand

The queue directories are the source of truth for the state of things. There is no separate maintained summary file. To see where things stand, run `/pb:status`, which summarises the live queues on demand: what is in progress, what is waiting on the developer, what was recently completed, and anything that needs developer attention (an environment problem, a broken main). `/pb:board` gives a bare queue listing. A `/pb:next` run also reports needs-action items in its chat run report as it goes.

## Claude Code Configuration

### CLAUDE.md files

`CLAUDE.md` files give Claude directory-scoped rules, auto-loaded by Claude Code when it works in or below that directory. Each repo carries its own, shipped as a template and copied in at bootstrap: the playbook's root `CLAUDE.md` (loaded when Claude Code launches from the playbook repo root), the project repo's root `CLAUDE.md` and `docs/spec/CLAUDE.md`, and the state repo's root `CLAUDE.md` and `tickets/CLAUDE.md`. Keep each one small and scoped to the rules that matter in that tree; the files themselves are the source of truth, so this handbook does not restate their contents.

#### Rule set: `docs/rules/`

The project's enforced rules live in `docs/rules/`. The rules check stage (see `/pb:next`) reads the whole directory, so every file here is enforced on every ticket. The bootstrap interview writes the starting rules; `/pb:customize` revises them and can add new rule files. Referencing the directory (not a fixed list of files) means a new rule category is just a new file, with no skill edit needed.

The directory ships with three rule files plus a `README.md`, all in [templates/project/docs/rules/](templates/project/docs/rules/); projects add more as needed:

- `coding-style.md`: project-specific style (naming, formatting, file layout, idioms) filled in during bootstrap, plus the default minimalism rules (keep it minimal, minimise complexity, don't overengineer, keep it as simple as possible) that ship with every project.
- `testing.md`: which kinds of tests are required and when (unit always, smoke for endpoints, e2e for UI flows), coverage expectations, and how to run each suite. Filled in during bootstrap and revised with `/pb:customize`.
- `documentation.md`: which documents the project requires (if any) and the rules for keeping them current. The rules check stage checks this file, so a doc it names that is missing or stale is fixed before the commit.

### docs/process.md (playbook)

A concise machine-readable description of this process. Claude reads it at session start so it knows how to behave. Lives in the playbook ([docs/process.md](docs/process.md)) so every project gets the same canonical version. Keep it short and direct; the full description is in this handbook.

### index.md files

An `index.md` is a lightweight index: it names what lives in its directory and links to the children, so a whole tree can be enumerated by reading only the `index.md` files without opening the heavier content beside them. The convention recurs across the repos, and each is kept current as its directory's contents change:

- The playbook's top-level [index.md](index.md) is the orientation map for Claude: what lives where across the playbook and a project's project/state repos. Cheap to load, enough to navigate without reading this handbook end to end.
- In the project repo, in `docs/spec/` and `docs/testing-manual/`, each directory's `index.md` lists its features/sub-features with their IDs, so tooling resolves the full set without loading every `detail.md` (see Spec Format, Testing Manual Format).

## Checks

A **check** is any pass/fail verification of the work. Every check produces a boolean result; they differ only in how that verdict is reached.

### Two kinds

- **Deterministic checks** run a command that yields the verdict: compile, lint, format, unit, smoke, e2e. There is no discretion: the command passes or it does not.
- **Judgement checks** require an agent to analyse the work against a named rule and decide. These cover anything in `project/docs/rules/`, the root and scoped `CLAUDE.md` files in the project repo, and the documents required by `documentation.md`: is the documentation current after this code change, does the code conform to the rule, is the fix the minimal change that solves the problem. Discretion is required, but the output is still a single boolean.

The two are interchangeable in the pipeline. A judgement check is not "softer" than a unit test: it must pass before the ticket advances, exactly like a test. What differs is the evidence behind the verdict (see below).

### Who evaluates them, and when

Checks run inside the `/pb:next` sub-agents, in the ticket's worktree, never against the main repo:

- The **implement** and **merge** sub-agents run the deterministic checks (compile, lint, the test suites) and capture their output.
- The **parent's end-of-turn reconciliation** re-checks the queues every turn, and each ticket's completion criteria require the evidence on disk, so neither kind of check can be claimed on confidence.
- The **developer** sees the same evidence in `/pb:review` and can re-run or re-judge any of it.

### What a check result records

Whatever its kind, every check result carries the same fields, so deterministic and judgement results read the same way in `evidence/` and in review:

- **Check**: what was verified (e.g. `unit tests`, or `docs/rules/documentation.md`).
- **Method**: how it was performed, the exact command run, or the rule that was analysed.
- **Result**: pass or fail.
- **Basis**: what the verdict rests on, the captured output that was read, or the reasoning that decided a judgement.
- **Fix notes**: on failure, what needs to change to make it pass.

## In-progress stages

A ticket in `in-progress/` goes through the stages for its type, in order, each run by its own sub-agent in the ticket's worktree. Each type's stages and their instructions are in a file in [docs/ticket-types/](docs/ticket-types/), and the default type is Work: a Fix ticket, and any type with no file of its own, uses [work.md](docs/ticket-types/work.md). The Work stages end with the ticket in `human-review/`:

- **Dev** writes the code, tests (unit tests for 100% coverage, plus smoke tests, e2e tests or both) and docs, following the rules. It runs individual tests as it works, then all tests at the end, until every test passes. It does not commit.
- **Test** runs all tests and fixes any failure properly (no skipped, deleted or loosened tests), until every test passes. It does not commit.
- **Rules check** checks every rule that applies, fixes every breach, and runs all tests until they pass. It does not commit.
- **Commit** runs all tests one final time, fixes any failure, commits and moves the ticket to `human-review/`.

A Debug ticket instead runs investigate then prove root cause ([debug.md](docs/ticket-types/debug.md)) and ends in `done/` with a new Fix ticket. No stage sends the ticket back to an earlier one, so a ticket never goes round a loop between stages.

Stages run individual tests while they work and all tests, the way the project's rules say to, when they check everything. See [Which tests to run](docs/process.md#which-tests-to-run).

## Verification and Evidence

A claim of "done" must be supported by evidence. Before any agent claims a check passes, it runs the check on the code as it stands, reads the full output, and saves that output as a file. A ticket's completion criteria require the file to exist, so completion cannot be claimed on confidence alone.

### The verification rule

Every agent, at every stage, follows the same sequence before claiming a check passes:

1. **Identify** the exact command that proves the claim.
2. **Run** it on the code as it stands. When all tests are run, the project's own tooling decides which checks need to run.
3. **Read** the full output, including the exit code and any failure count.
4. **Confirm** the output actually supports the claim.
5. **Capture** the output to the evidence store (below), then claim the result and point at the evidence.

For a judgement check there is no command to run: the agent reads the rule and the relevant code in place of steps 1-3, then captures its written assessment (the rule named, the verdict, and the reasoning) as the evidence in step 5. The discipline is the same: a verdict reached fresh, recorded as a file the parent and developer can both see.

Checks run in the foreground. A sub-agent runs each check and blocks until it returns; it never launches a long check (e.g. e2e) in the background and ends the turn waiting to be woken, which stalls silently and makes no progress.

### The evidence store

Proof for each ticket lives in the `evidence/` subdir of the ticket's own directory. Because evidence travels inside the ticket directory, it survives every queue move and is archived self-contained when the ticket reaches `done/<id>/`.

**One subdir per pass.** Each implement pass captures into its own numbered subdir, so a redone ticket keeps the history of every pass rather than overwriting it:

```
<ticket>/
  evidence/
    implementation-1/   # first implement pass
    implementation-2/   # re-implemented after a human rejection
    ...
    merge/              # post-merge checks on main
```

An agent allocates its subdir by taking one more than the highest existing number for its kind (the first implement pass writes `implementation-1/`, the next `implementation-2/`); the merge stage writes to `evidence/merge/`.

Older passes are kept only as history: nothing ever reaches back into them to fill a gap in a newer pass. The **latest** `implementation-N/` must, on its own, hold **all** the evidence needed to prove the **entire** change (not just the part that pass altered), because human review and the ticket card read only the latest pass, so a fact missing from it is treated as missing from the ticket. And every artifact must be **captured fresh from the code in that pass's commit**: screenshots and other evidence are never copied, carried forward, or reused from an earlier `implementation-N/`, since evidence from a previous version of the code no longer proves the current code. A re-implementation re-captures the whole required set into its own subdir even when its diff is one line or touches no UI. What goes in each subdir:

- **Test output.** The full captured run for each suite: `unit.txt`, `smoke.txt`, `e2e.txt` (or per-run files). Exit code visible. Plus any other artefacts the run produces.
- **Screenshots.** Each file name starts with `before-` or `after-`, and a comparison page shows the pairs side by side, with a switch that highlights what to look for in the after (see [docs/screenshots.md](docs/screenshots.md)). For any change that affects the UI, a screenshot of each affected view in **both light and dark mode** when the app has a light/dark mode setting, or once in its default mode when it has none, in a `screenshots/` subdirectory. Capture them however works, but never by committing capture code to `project/`: a screenshot must need no committed change to the project tree (no added test, helper, or env plumbing). Any capture script lives outside the project tree, in the ticket's `evidence/` dir or a temp dir, and is discarded. Every screenshot the latest pass needs must sit in that pass's own `screenshots/` dir, **captured fresh from that pass's code**; a re-implementation re-captures them all against its own commit and never copies or carries them forward from an earlier `implementation-N/`, even when the pass alters no pixel.
- **Videos.** For a ticket that adds or changes an animation or an interactive element, the fewest short videos that show it in action, usually one, in a `videos/` subdirectory. They are recorded from the running app on that pass's code, like the screenshots. A pass with no video has the reason in `no-video.txt`, which the review shows you. See [docs/videos.md](docs/videos.md).
- **Command transcripts.** For anything else a claim rests on (a build log, a migration run, a manual reproduction of a bug), the captured command and its output.

The store is append-only within a run and overwritten on the next run of the same check, so it always reflects the latest verified state. It is the developer's first stop in `/pb:review`: read the captured evidence before re-running anything by hand, and only dig deeper where the evidence is missing or unconvincing.

### Where it is enforced

The capture is written into the success condition of every sub-agent (each in-progress stage, merge) in `/pb:next`, so a ticket cannot move to the next queue until its evidence is on disk. `/pb:debug` captures the bug reproduction the same way. Because the proof is a file the parent and the developer can both see, "I verified it" stops being something the agent asserts and becomes something anyone can check.

## Maximising Autonomy

The goal is for Claude to operate without interruption except at the human approval gate. Three things make this possible.

### Skills

Skills are pre-written instructions that tell Claude exactly how to behave at each stage. Without them, Claude will drift: asking unnecessary questions, varying its approach between sessions, or missing steps. With them, invoking `/pb:next` always produces the same reliable behaviour. Each skill is a markdown file in the playbook under [.claude/commands/pb/](.claude/commands/pb/), exposed to Claude Code as a slash command when launched from the playbook repo. The full set is in the Skills section above.

Skills drive Claude's implementation work and interactive review sessions. They do not enforce rules: rules written in a skill are just instructions Claude may or may not follow. Enforcement comes from each ticket's completion criteria together with the parent's end-of-turn reconciliation.

### Ticket completion criteria

> **Note on `/goal`.** Earlier versions of this process leaned on a `/goal` slash command: a pass condition re-checked after every turn by a "goal evaluator". That mechanism never actually worked from a skill (only a human typing `/goal` invokes it, and one session can hold only one goal), so the `/goal` text was inert. It has been removed. What remains is the plain-English ticket completion criteria each stage carries, gated by the parent's end-of-turn reconciliation, described below. If hard, automatic enforcement is ever wanted back, the route is Claude Code `Stop`/`SubagentStop` hooks, not `/goal`.

**Ticket completion criteria** are the state a session or sub-agent must reach before it is "done". They are plain text in the agent's prompt. They are not self-enforcing: what makes the loop safe is that `pb:next` re-runs `next-tickets.ts` at the end of every turn and refuses to finish while `in-progress/` is non-empty, and that the criteria demand their proof on disk. So an agent cannot quietly claim completion: the queue state and the evidence files are the record, not the agent's say-so.

The criteria have two parts:
- **Success condition:** the externally observable state that means the work is finished (files in specific queues, tests passing, checks green, docs updated, commits made).
- **Environment problem:** the one stop condition: a broken environment stops the run (see [When something goes wrong](#when-something-goes-wrong)). A single stuck stage does not stop the run; it is run again.

The completion criteria cover both jobs that automatic hooks would otherwise handle:

- **Queue transitions.** The success condition names the target queue ("the ticket directory has been moved from `in-progress/` to `human-review/`"). The sub-agent moves the directory itself when it is ready, via `bun ../scripts/move.ts <id> <target-queue>` (run from `state/`), which handles the paths.
- **Quality checks.** The success condition names the checks that must pass ("lint clean, unit tests pass, smoke tests pass, e2e tests pass"). The sub-agent runs them and fixes failures until they pass; the captured output on disk is the proof.
- **Evidence.** The success condition requires the proof to exist on disk, not just the agent's say-so ("the test output and screenshots are captured to the ticket's `evidence/` subdir"). This turns "should pass" into a file the developer can open. See Verification and Evidence.

The development loop relies on this in three places:

- `/pb:next`'s own top-level loop condition terminates the loop when forward progress is exhausted (`merge-queue/` empty, every unblocked `todo/` ticket moved downstream).
- Each per-ticket sub-agent (merge, each in-progress stage) has its own completion criteria scoped to that ticket, with its own timeout.
- A sub-agent that does not meet its completion criteria has its stage run again. The loop never falls back to serial, and an environment problem stops it. See [When something goes wrong](#when-something-goes-wrong).

The full criteria text used at each stage is in [.claude/commands/pb/next.md](.claude/commands/pb/next.md). To interrupt early, stop the run; `/pb:status` shows the live state from the queues.

### Sandbox VM (Multipass or similar)

By default Claude Code asks for a command approval before running shell commands, writing files, or calling tools. Every approval halts `/pb:next` until the developer answers it, which defeats the point of an unattended loop.

Pre-approving specific commands in `.claude/settings.json` (test runners, linter, formatter, git, smoke scripts) sounds reasonable but does not scale: Claude reliably finds new command shapes that fall outside the allowlist (a new flag, a piped variant, a command nested inside `bash -c`), and each one halts the loop. Maintaining the allowlist becomes its own task, and approval requests still keep slipping through whenever Claude reaches for a command no one anticipated.

The answer is to turn permissions off and run Claude inside a VM, while sharing the repos between the host and the VM so the developer keeps full, live visibility:

1. Spin up a lightweight Ubuntu VM with Multipass (or equivalent).
2. Clone the playbook repo on the host; bootstrap creates the project and state repos inside it. Share that directory into the VM (e.g. `multipass mount`), so the host and the VM operate on the same files.
3. In the VM, install the prerequisites and launch Claude Code from the playbook repo root (see Setup). The committed `.claude/settings.json` runs with permission prompts off, so `/pb:next` never stalls waiting for approval.
4. Claude runs the loop in the VM, editing the shared repos. The developer works on the host: reading code, running the app, watching progress via `/pb:status`, and doing reviews, all live, because the files are the same.

What the VM contains is command execution: a reckless command hits the VM's own OS and tooling, not the host system. The repos are deliberately shared, so they sit outside that wall; git is what protects them. Every change is committed and revertible, and changes surface in `/pb:review` before they land. The developer never has to leave the host to see what Claude is doing.

This applies to both repos, by two distinct mechanisms:

- **Project repo.** Code changes happen in a per-ticket worktree and are committed there using the commit template (`templates/commit-template/`). `merge-ticket.ts` chains the approved worktrees, each rebased onto the one before, and fast-forwards the project branch to the last one.
- **State repo.** The state repo is itself a git repo whose history is an audit log: every significant change (a stage transition, a ticket admitted, a ticket created) is committed as its own ticket-scoped commit. The mutation scripts (`move`, `setup-ticket`) commit automatically; agents commit free-form edits with `commit-state.ts`. Ticket-scoped pathspecs plus a lock-retry loop keep the parallel `pb:next` sub-agents, up to the `Max parallel jobs` setting in [config.md](config.md), from producing muddled or colliding commits. So `git -C state log --oneline` reads as a per-ticket trail of how each ticket moved through the pipeline, and any state change can be reverted. Give the state repo a remote and the agent pushes to it after the commit that ends a piece of work, which is the only thing that gets the queues and the evidence off the machine: the playbook gitignores `state/`, so a fresh playbook clone brings none of it. Without a remote the state exists in exactly one place. See [Moving to a new machine](README.md#moving-to-a-new-machine).
