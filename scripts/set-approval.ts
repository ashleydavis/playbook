#!/usr/bin/env bun
//
// Record where an issue stands with the developer, in its index.md.
//
// Usage (run with the state repo as the current working directory):
//   bun ../scripts/set-approval.ts <id> <pending|approved|revise>
//
// Inserts or replaces the `**Approval:**` line of a ticket in issues/ and
// commits the issue's directory, so a History note written just before this runs
// is in the same commit. Only an approved issue is worked on by pb:next.
//

import { readFile, readdir, writeFile } from "node:fs/promises";
import { join } from "node:path";

import { commitState } from "./lib/commit-state";
import { type Approval, APPROVALS } from "./lib/ticket-meta";

//
// Raised for any failure the person running the script can fix. The CLI prints
// its message and exits non-zero.
//
export class ApprovalError extends Error {}

//
// Reads the approval argument, rejecting any word the process does not use.
//
export function parseApprovalArg(value: string): Approval {
    const approval = APPROVALS.find((known) => known === value);
    if (!approval) {
        throw new ApprovalError(
            `Unknown approval '${value}': must be one of ${APPROVALS.join(", ")}.`,
        );
    }
    return approval;
}

//
// Returns an index.md with its approval line set. A new line goes after the
// ticket's Type, or its ID when it has no Type, to stay with the other fields.
//
export function setApproval(indexMd: string, approval: Approval): string {
    const line = `**Approval:** ${approval}`;
    if (/^\*\*Approval:\*\*.*$/m.test(indexMd)) {
        return indexMd.replace(/^\*\*Approval:\*\*.*$/m, line);
    }
    for (const field of [/^\*\*Type:\*\*.*$/m, /^\*\*ID:\*\*.*$/m]) {
        const match = field.exec(indexMd);
        if (match) {
            const end = match.index + match[0].length;
            return `${indexMd.slice(0, end)}\n${line}${indexMd.slice(end)}`;
        }
    }
    return `${line}\n${indexMd}`;
}

//
// Writes the approval into an issue's index.md. The ticket has to be in issues/,
// because approval means nothing for a ticket in any other queue.
//
export async function updateApproval(
    id: string,
    approval: Approval,
    ticketsDir: string,
): Promise<void> {
    const indexPath = join(ticketsDir, "issues", id, "index.md");
    let indexMd: string;
    try {
        indexMd = await readFile(indexPath, "utf8");
    }
    catch (error) {
        throw new ApprovalError(`Cannot read issue '${id}' in issues/: ${error}`);
    }
    await writeFile(indexPath, setApproval(indexMd, approval));
}

//
// Checks the arguments, updates the issue and commits it.
//
async function main(argv: string[]): Promise<void> {
    const [id, value] = argv;
    if (!id || !value) {
        console.error(`usage: set-approval.ts <id> <${APPROVALS.join("|")}>`);
        process.exit(1);
    }
    const ticketsDir = join(process.cwd(), "tickets");
    try {
        await readdir(ticketsDir);
    }
    catch {
        console.error(
            `no tickets/ directory in ${process.cwd()}: run from the state repo root`,
        );
        process.exit(1);
    }
    try {
        const approval = parseApprovalArg(value);
        await updateApproval(id, approval, ticketsDir);
        console.log(`set approval for ${id}: ${approval}`);
        await commitState(process.cwd(), `set approval ${id} -> ${approval}`, [
            `tickets/issues/${id}`,
        ]);
    }
    catch (error) {
        if (error instanceof ApprovalError) {
            console.error(error.message);
            process.exit(1);
        }
        throw error;
    }
}

// Only run the CLI when invoked directly, not when imported by tests.
if (process.argv[1] === __filename) {
    main(process.argv.slice(2)).catch((error) => {
        console.error(error);
        process.exit(1);
    });
}
