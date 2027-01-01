// Review-snapshot helpers used by only one caller each: resolve the default
// path, read the snapshot back, and mark a row actioned. The
// shared builders (snapshotQueue, buildSnapshot, writeSnapshot) live in
// ./lib/review-snapshot.ts.
//
// The snapshot is good for the whole review, however long that takes. Only
// start-review.ts builds a new one, so numbers and outcomes never change part way
// through a review.

import { readFile } from "node:fs/promises";
import { join } from "node:path";

import type { ReviewSnapshot } from "./lib/review-snapshot";

// The review snapshot's default filename, resolved against the state repo's
// working directory. start-review.ts writes here and format-ticket-selection.ts
// reads here, so the pb:review skill never has to name or thread the path.
// pb:issue:review has its own file, so both reviews can be open at once.
export const DEFAULT_SNAPSHOT_FILE = ".pb-review-snapshot.json";
export const ISSUES_SNAPSHOT_FILE = ".pb-issue-review-snapshot.json";

export function defaultSnapshotPath(
    queue: string,
    cwd: string = process.cwd(),
): string {
    if (queue === "issues") {
        return join(cwd, ISSUES_SNAPSHOT_FILE);
    }
    return join(cwd, DEFAULT_SNAPSHOT_FILE);
}

// Read the review snapshot. Returns null when it is missing or unreadable.
export async function readSnapshot(path: string): Promise<ReviewSnapshot | null> {
    try {
        return JSON.parse(await readFile(path, "utf8")) as ReviewSnapshot;
    } catch {
        return null;
    }
}

// Mark one row actioned (checked, with its outcome). Returns true when the ID
// was in the snapshot, false otherwise.
export function markSnapshot(
    snapshot: ReviewSnapshot,
    id: string,
    outcome: string,
): boolean {
    const entry = snapshot.tickets.find((e) => e.id === id);
    if (!entry) {
        return false;
    }
    entry.checked = true;
    entry.outcome = outcome;
    return true;
}
