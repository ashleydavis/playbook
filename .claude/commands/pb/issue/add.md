---
name: pb:issue:add
description: "Invoke when the developer reports a bug to be fixed ahead of the todo queue. Finds and runs a working repro case, then files the bug in issues/ already approved, so pb:next works on it before todo/. Files a Debug ticket when the bug cannot be reproduced. Use pb:add for features and chores. Keywords: issue, add issue, report a bug, log an issue, file a bug, bug report, fix first, repro, reproduce."
---

# pb:issue:add

File one bug the developer reports: `$ARGUMENTS`. It lands in `issues/` already approved, because the developer asked for it. What an issue must contain and how to file it are in [docs/issues.md](../../../../docs/issues.md). Read that first.

## Output style

Follow the project's [output format](../../../../docs/output-format.md) (load it once per session if it is not already in your context). Specific to this skill:

- Confirm the issue in a few lines: its ID, type, one-line description and repro case.

## Steps

1. If no bug is given, ask what goes wrong and stop until the developer answers.
2. Look for a ticket that already covers the bug, in every queue:
   - **An issue that is not approved yet:** approve it with `(cd state && bun ../scripts/set-approval.ts <id> approved)`, say so and stop.
   - **Any other open ticket:** say which one and stop.
   - **An issue in `aborted/`:** the developer has changed their mind. File the bug again with a new ID and link the old one in its Notes.
3. Reproduce the bug on main. Work the steps out yourself from the report, the code and the testing manual. Keep all test data inside the project directory.
4. Settle every decision the fix leaves open (see [Decisions](../../../../docs/process.md#decisions)). Ask the developer only about choices the project's rules, spec and code do not settle.
5. File the issue with `**Approval:** approved`:
   - **Reproduced:** type `Fix` when the cause is known, otherwise `Debug`.
   - **Could not be reproduced:** type `Debug`. In place of the Repro Case, write what the developer reported and everything you tried. Its first acceptance criterion is a working repro case. Say in the confirmation that there is no repro case yet.
6. Add a History entry saying the developer added the issue, then commit it.

## Example

```
Developer: /pb:issue:add the toolbar overlaps the breadcrumb when the window is narrow

Filed toolbar-4 in issues/, approved
- Type: Fix
- The toolbar covers the end of the breadcrumb trail below 700 pixels wide.
- Repro: open a repo, make the window 650 pixels wide. Happens every time.
```

## Next

Recommend the developer run:
- `pb:next`: to fix it. A run already in progress picks it up when a slot is free.
