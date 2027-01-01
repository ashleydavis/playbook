# <id>: <short title>

**ID:** <id>
**Type:** <Work | Feature | Tweak | Test coverage | Doc | Scaffolding | Refactor | Debug | Fix>
**Approval:** <pending or approved, on an issue only; remove this line on any other ticket>
**Depends on:** <comma-separated ticket IDs, or remove this line if none>
**Priority:** 100
**Platforms:** <comma-separated platforms this ticket may be worked on (linux, darwin, win32), or remove this line if any>

<Briefest one-line description of what needs to be done.>

<!--
Template for a ticket's lightweight surface (state/tickets/<queue>/<id>/index.md).
The ID, type, dependencies, and a one-line description. This is what tooling and AI read to
enumerate tickets without loading every full body. The full ticket body is in the sibling detail.md.

The ticket is a directory named by its ID, containing this index.md plus detail.md and an optional evidence/ subdir.
The **ID:** field is the source of truth; the directory name mirrors it. New tickets start in todo/.

- ID form: {feature-id}-{n}, n incrementing per feature. Tickets not tied to a feature use a misc/infra prefix.
- Where possible, number n in execution order so a dependent ticket has a higher number than what it depends on. This is a reading-order hint only; **Depends on:** is what gates execution.
- **Priority:** lower number = higher priority. Used by next-tickets.ts and board-tickets.ts to order tickets within a queue. Default 100 when omitted so legacy tickets behave as today. The line may be omitted; tooling treats absence as 100.
- **Approval:** on a ticket filed in issues/ only: pending, approved or revise. next-tickets.ts reports an issue as work only when it is approved. Change it with set-approval.ts. See docs/issues.md.
- **Platforms:** optional. Locks the ticket to the listed platforms (Node's process.platform names: linux, darwin, win32). next-tickets.ts admits a locked ticket to in-progress only on one of those platforms. Absent means any platform. Set or clear it with set-platforms.ts (pb:platforms).

This file is a reference, not a ticket. Copy the shape; replace every placeholder.
-->
