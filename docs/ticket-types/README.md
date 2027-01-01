# Ticket types

Each file here lists the stages a ticket of one type goes through in `in-progress/`, in order, and the instructions for each stage. `pb:next` reads the file named after the ticket's `**Type:**` in lowercase with spaces as hyphens (`Debug` is `debug.md`, `Test coverage` is `test-coverage.md`). The default type is Work: a Fix ticket, and any other type with no file of its own, uses [work.md](work.md).

- Each stage is run by a new sub-agent in the ticket's worktree. A sub-agent is never reused for a later stage or a re-run of a stage.
- A stage starts when the one before it returns.
- No stage sends the ticket back to an earlier stage. Each fixes what it finds itself.
- The last stage moves the ticket out of `in-progress/`.

To give a type its own stages, add a file for it with one `## <stage>` heading per stage, in order, each followed by that stage's instructions as bullets.

## Every stage, whatever the type

- Reads the ticket (`index.md` and `detail.md`) and Verification and Evidence in the [pb:next](../../.claude/commands/pb/next.md) skill before it starts.
- Captures what it runs to the ticket's latest `evidence/implementation-N/`, and re-captures any earlier evidence its own changes make stale. When it retakes a screenshot, it runs the comparison page script again (see [screenshots.md](../screenshots.md)). When its changes affect what a video shows, it records the video again (see [videos.md](../videos.md)).
- Runs tests as [Which tests to run](../process.md#which-tests-to-run) says: individual tests for its own changes and investigations, and all tests, the way the project's rules say to, when it checks everything.
- Records in the ticket's History each fault it fixed and each decision it made.
- Settles every choice the ticket does not cover, following the project's rules and style guides. When a rule or style guide calls for something the ticket does not mention, does what the rule says. When a rule needs an approval the ticket does not give, leaves that one thing unchanged and records that as the decision made.
- Files each bug it finds that its ticket did not cause and does not cover, as [issues.md](../issues.md) says, when it finds it. Then carries on with its ticket.
- Never leaves a question or a decision for the developer, in the ticket or anywhere else (see [Decisions](../process.md#decisions)).
- Leaves no process running (see Agent cleanup in the [pb:next](../../.claude/commands/pb/next.md) skill).
- Never runs `git`. The one exception is a Commit stage, which runs `git` only to commit.
