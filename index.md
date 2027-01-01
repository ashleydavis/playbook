# Playbook Index

A compact orientation map: what lives where across the playbook and a project's project/state repos. Read when looking something up; read the handbook for full detail.

## In this playbook
- [README.md](README.md): short orientation for anyone landing in the repo.
- [handbook.md](handbook.md): full process description (human reference).
- [docs/process.md](docs/process.md): concise version Claude reads at session start.
- [config.md](config.md): global settings for the process, such as Max parallel jobs.
- [docs/output-format.md](docs/output-format.md): how skills present output to the developer.
- [docs/ticket-selection.md](docs/ticket-selection.md): shared ticket selection menu format.
- [docs/issues.md](docs/issues.md): how bugs found during the work are filed, approved and revised.
- [docs/ticket-types/](docs/ticket-types/): the in-progress stages for each ticket type and each stage's instructions.
- [docs/screenshots.md](docs/screenshots.md): how screenshots are named and how to make their comparison page.
- [docs/videos.md](docs/videos.md): when a ticket gets a video, how to record it and what is written when there is none.
- [docs/plans/](docs/plans/): implementation plans.
- [docs/decisions.md](docs/decisions.md): chronological log of decisions about the process (what changed and why), newest first.
- [CLAUDE.md](CLAUDE.md): standing instructions, loaded when Claude Code launches from the playbook repo root.
- [glossary.md](glossary.md): standard terminology.
- [.claude/commands/pb/](.claude/commands/pb/): help, status, board, queue, plan/break, docs, add, promote, rank, platforms, next, review, debug, customize, reset.
- [.claude/commands/pb/bootstrap/](.claude/commands/pb/bootstrap/): new, existing. Run once per project (`pb:bootstrap:*`).
- [.claude/commands/pb/issue/](.claude/commands/pb/issue/): add, review. The issues queue (`pb:issue:*`).
- [.claude/commands/pb/next/](.claude/commands/pb/next/): preview. Says what `pb:next` would do without doing it (`pb:next:preview`).
- [.claude/settings.json](.claude/settings.json): Claude Code settings for the playbook repo (permission prompts off).
- [templates/](templates/): all templates, with its own [README.md](templates/README.md) and [index.md](templates/index.md). `project/` and `state/` are scaffolded into new projects by `pb:bootstrap:*`; `feature-template/` and `ticket-template/` are copied per ticket by `pb:plan:break`/`pb:add`; `commit-template/` is registered in place via `git config commit.template`.
- [scripts/move.ts](scripts/move.ts): moves a ticket between queues.
- [scripts/format-ticket-selection.ts](scripts/format-ticket-selection.ts): formats ticket selection menus for skills.
- [scripts/reset-loop.ts](scripts/reset-loop.ts): unwinds a run (in-progress -> todo, tears down worktrees). Used by `pb:reset`.
- [scripts/install-prereqs.sh](scripts/install-prereqs.sh): installs git, bun, and Claude Code on the machine that runs Claude Code (usually the VM).
- [scripts/setup-host.sh](scripts/setup-host.sh): one-time host setup for the sandbox VM (Multipass, NFS server, IP forwarding).
- [scripts/vm.sh](scripts/vm.sh): brings the sandbox VM up with this repo NFS-mounted and opens a shell in it (`up`, `shell`, `stop`, `status`).

## In a project repo (project-specific)

Paths below are under `project/` when working from the playbook root (e.g. `project/docs/spec/`). None are required; they are conventions a project may adopt. Whatever docs and rules a project keeps are respected and kept current with the code.

- `CLAUDE.md` at the root: project-specific instructions (stack, how to run, comms style), if present. Knows nothing about the playbook; the rules enforced by agents live in `docs/rules/`, not in `CLAUDE.md`.
- `docs/spec/`: source of truth. `docs/spec/index.md` is the feature index; each `<feature>/index.md` declares an ID; `<feature>/detail.md` is the full spec.
- `docs/testing-manual/`: mirrors `docs/spec/`. `detail.md` for full steps.
- `docs/rules/`: the enforced rule set (coding-style, testing, documentation, and any others). The rules check stage reads it in full. Tuned with `pb:customize`.
- `docs/roadmap.md`: forward-looking ideas.
- Code, tests, derived docs: project-specific layout. See the project repo's CLAUDE.md.

## In a state repo (project-specific)

Paths below are under `state/` when working from the playbook root (e.g. `state/tickets/todo/`).

- `tickets/{issues,todo,backlog,in-progress,human-review,merge-queue,done}/`: the pipeline queues plus `issues/` (bugs, worked before `todo/` once approved) and `backlog/` (captured work, not picked by `pb:next` until promoted). Each holds one directory per ticket (`<id>/` with `index.md` (brief) + `detail.md` (full) plus an optional `evidence/`); listing a queue enumerates IDs. `todo/` admission order for `pb:next` is by `**Priority:**` then ID.

## Conventions
- A ticket's ID is `{feature-id}-{n}`, declared in its `index.md` `**ID:**` field and mirrored by the ticket's directory name.
- A feature's ID is declared in its `index.md` `**ID:**` field. Globally unique, flat kebab-case.
- Project and state repos nest under the playbook repo, as `project/` and `state/`.
