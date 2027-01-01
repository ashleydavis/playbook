#!/usr/bin/env bun
// Report the board: every ticket queue and side pen, with the tickets to display
// in each. Backs pb:board.
//
// Usage (run with the state repo as the current working directory):
//   bun playbook/scripts/board-tickets.ts
//
// Prints a JSON object keyed by queue (in board order), each value an object:
//
//   { count, truncated, tickets: [{ id, description, dependsOn, priority }] }
//
//   count      total tickets in the queue (the real size, never capped).
//   truncated  true when count exceeds DISPLAY_LIMIT, so the board should show a
//              "..." marker to indicate there are more tickets than displayed.
//   tickets    up to DISPLAY_LIMIT tickets, each with its ID, one-line
//              description, dependency IDs and priority. An issue also has its
//              approval: pending, approved or revise.
//
// Every queue is capped at DISPLAY_LIMIT tickets for display so a huge backlog
// never floods the board; the count field still reports the true total. Queues
// are listed in pipeline order with backlog (upcoming work) after todo, then
// done. Aborted tickets are a dead end, so the board does not show them.
// Every queue's tickets are ordered by priority then ID, so the highest
// priority tickets are shown first, with each ticket placed after its
// dependencies in the same queue.
//
// The shared ticket-reading helpers (readTicket, listTicketIds, BoardTicket)
// live in ./lib/board-tickets.ts; this file holds the board() report and CLI.

import { readdir } from "node:fs/promises";
import { join } from "node:path";

import { type BoardTicket, listTicketIds, readTicket } from "./lib/board-tickets";
import { compareTickets } from "./lib/ticket-meta";

// Every queue and side pen the board shows, in display order: the pipeline
// queues first (with issues, which are worked first, before todo and backlog after it), then recently completed work.
// Aborted tickets are a dead end and are deliberately left off the board.
export const QUEUES = [
    "issues",
    "todo",
    "backlog",
    "in-progress",
    "human-review",
    "merge-queue",
    "done",
] as const;

export type BoardQueue = (typeof QUEUES)[number];

// Most tickets shown per queue. The count field still reports the true total.
export const DISPLAY_LIMIT = 5;

export interface QueueBoard {
    count: number;
    truncated: boolean;
    tickets: BoardTicket[];
}

export type Board = Record<BoardQueue, QueueBoard>;

//
// Orders tickets by priority then ID, with each ticket placed after every
// dependency that sits in the same queue. A cycle is not workable, so any
// remaining tickets are appended in priority order rather than dropped.
//
export function orderByDependencies(tickets: BoardTicket[]): BoardTicket[] {
    const queueIds = new Set(tickets.map((ticket) => ticket.id));
    const remaining = [...tickets].sort(compareTickets);
    const emitted = new Set<string>();
    const ordered: BoardTicket[] = [];
    while (remaining.length > 0) {
        const index = remaining.findIndex((ticket) =>
            ticket.dependsOn.every(
                (dependency) =>
                    !queueIds.has(dependency) || emitted.has(dependency),
            ),
        );
        if (index === -1) {
            for (const ticket of remaining) {
                ordered.push(ticket);
            }
            break;
        }
        const [next] = remaining.splice(index, 1);
        ordered.push(next);
        emitted.add(next.id);
    }
    return ordered;
}

async function orderedTickets(
    ticketsDir: string,
    queue: BoardQueue,
    limit: number,
): Promise<BoardTicket[]> {
    const ids = await listTicketIds(join(ticketsDir, queue), false);
    const tickets = await Promise.all(
        ids.map((id) => readTicket(ticketsDir, queue, id)),
    );
    return orderByDependencies(tickets).slice(0, limit);
}

// Core logic: given the tickets/ directory, return the per-queue board.
export async function board(
    ticketsDir: string,
    limit: number = DISPLAY_LIMIT,
): Promise<Board> {
    const result = {} as Board;
    for (const queue of QUEUES) {
        const queueDir = join(ticketsDir, queue);
        const allIds = await listTicketIds(queueDir, false);
        const shown = await orderedTickets(ticketsDir, queue, limit);
        result[queue] = {
            count: allIds.length,
            truncated: allIds.length > limit,
            tickets: shown,
        };
    }
    return result;
}

async function main(): Promise<void> {
    const ticketsDir = join(process.cwd(), "tickets");
    try {
        await readdir(ticketsDir);
    } catch {
        console.error(
            `no tickets/ directory in ${process.cwd()}: run from the state repo root`,
        );
        process.exit(1);
    }
    console.log(JSON.stringify(await board(ticketsDir)));
}

if (process.argv[1] === __filename) {
    main().catch((err) => {
        console.error(err);
        process.exit(1);
    });
}
