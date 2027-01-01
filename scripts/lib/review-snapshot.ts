// Shared review-snapshot builders: snapshot a queue into checklist rows and
// write the snapshot. start-review.ts builds and writes it, and
// format-ticket-selection.ts writes it after marking a row. The read/mark helpers
// that only one caller uses stay in ../review-snapshot.ts.
//
// The review snapshot is the source of truth for the pb:review checklist AND a
// render cache: a snapshot of the human-review/ queue whose order fixes the
// numbering, whose rows persist (checked, with an outcome) after a ticket leaves
// the queue, and where each row carries a precomputed `card` with everything
// pb:review needs to print that ticket's summary and inspect menu.

import { readdir, writeFile } from "node:fs/promises";
import type { Dirent } from "node:fs";
import { join } from "node:path";

import { readTicket } from "./board-tickets";
import { compareTickets } from "./ticket-meta";
import { gatherCard, type TicketCard } from "../ticket-card";

// One row of the checklist. `checked`/`outcome` are set when the developer
// actions the ticket; the row (and its card) stay in the snapshot afterwards.
export interface SnapshotEntry {
    id: string;
    description: string;
    checked?: boolean;
    outcome?: string | null;
    card?: TicketCard;
}

// The on-disk review snapshot.
export interface ReviewSnapshot {
    queue: string;
    tickets: SnapshotEntry[];
}

// Snapshot a queue into unchecked rows, in the same order the menus use
// (priority then ID), each row carrying its precomputed render card. Of the
// issues, only those waiting for approval are included: an approved one is
// already decided, and one sent back for revision is not ready to look at.
export async function snapshotQueue(
    ticketsDir: string,
    queue: string,
): Promise<SnapshotEntry[]> {
    let entries: Dirent[] = [];
    try {
        entries = await readdir(join(ticketsDir, queue), {
            withFileTypes: true,
        });
    } catch {
        entries = [];
    }
    const ids = entries
        .filter((e) => e.isDirectory())
        .map((e) => e.name);

    const tickets = [];
    for (const id of ids) {
        const ticket = await readTicket(ticketsDir, queue, id);
        if (queue === "issues" && (ticket.approval ?? "pending") !== "pending") {
            continue;
        }
        tickets.push(ticket);
    }
    tickets.sort((a, b) =>
        compareTickets(
            { id: a.id, priority: a.priority ?? 100 },
            { id: b.id, priority: b.priority ?? 100 },
        ),
    );

    const rows: SnapshotEntry[] = [];
    for (const t of tickets) {
        rows.push({
            id: t.id,
            description: t.description,
            checked: false,
            outcome: null,
            card: await gatherCard(ticketsDir, queue, t.id),
        });
    }
    return rows;
}

// Build a fresh review snapshot for a queue.
export async function buildSnapshot(
    ticketsDir: string,
    queue: string,
): Promise<ReviewSnapshot> {
    return {
        queue,
        tickets: await snapshotQueue(ticketsDir, queue),
    };
}

// Write the snapshot. Every update goes through here so the file always has the
// same layout.
export async function writeSnapshot(
    path: string,
    snapshot: ReviewSnapshot,
): Promise<void> {
    await writeFile(path, JSON.stringify(snapshot, null, 2) + "\n");
}
