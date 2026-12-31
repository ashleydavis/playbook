# Playbook config

Global settings for the process. Claude reads this at session start, and `scripts/next-tickets.ts` reads it on every run.

Change a setting by editing its Value cell. Keep every setting as a row in the table: the report reads `Max parallel jobs` from its row. A value it cannot use stops the report with an error naming this file.

| Setting | Value | What it controls |
| --- | --- | --- |
| Max parallel jobs | 10 | The most tickets `pb:next` keeps in flight at once, and the most sub-agents it runs at the same time. A whole number of at least 1. |
