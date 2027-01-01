#!/usr/bin/env bun
//
// Report every ticket in one queue, for pb:queue.
//
// Usage (run with the state repo as the current working directory):
//   bun playbook/scripts/queue-tickets.ts <queue>
//
// Prints a JSON object:
//
//   { queue, count, tickets: [{ id, description, dependsOn, priority }] }
//
// An issue also has its approval: pending, approved or revise.
//
// Every ticket in the queue is listed, with no display cap. issues/, todo/ and
// backlog/ are ordered by priority then ID; done/ is ordered most recently completed
// first; every other queue is ordered by ID.
//
// The queue must be one of the names in lib/move.ts QUEUES, which keeps an
// argument from naming a directory outside tickets/.
//

import { readdir } from "node:fs/promises";
import { join } from "node:path";

import { type BoardTicket, listTicketIds, readTicket } from "./lib/board-tickets";
import { QUEUES, type Queue } from "./lib/move";
import { compareTickets } from "./lib/ticket-meta";

export interface QueueTicketsReport {
    queue: Queue;
    count: number;
    tickets: BoardTicket[];
}

//
// Answers whether a string names a queue the process uses. The check covers
// every valid queue, including the side pens, so the CLI rejects anything else
// before it builds a path under tickets/.
//
export function isQueue(value: string): value is Queue {
    return QUEUES.some((queueName) => queueName === value);
}

//
// Lists every ticket in one queue with the fields pb:queue shows. The queue
// must be valid; callers take it from isQueue or the CLI's checked argument.
//
export async function queueTickets(
    ticketsDir: string,
    queue: Queue,
): Promise<QueueTicketsReport> {
    const queueDir = join(ticketsDir, queue);
    const ids = await listTicketIds(queueDir, queue === "done");
    const tickets = await Promise.all(
        ids.map((id) => readTicket(ticketsDir, queue, id)),
    );
    if (queue === "issues" || queue === "todo" || queue === "backlog") {
        tickets.sort(compareTickets);
    }
    return {
        queue,
        count: tickets.length,
        tickets,
    };
}

async function main(): Promise<void> {
    const queueName = process.argv[2];
    if (!queueName) {
        console.error(
            `usage: bun scripts/queue-tickets.ts <queue>. Queues: ${QUEUES.join(", ")}.`,
        );
        process.exit(1);
    }
    if (!isQueue(queueName)) {
        console.error(
            `unknown queue "${queueName}". Queues: ${QUEUES.join(", ")}.`,
        );
        process.exit(1);
    }
    const ticketsDir = join(process.cwd(), "tickets");
    try {
        await readdir(ticketsDir);
    } catch {
        console.error(
            `no tickets/ directory in ${process.cwd()}: run from the state repo root`,
        );
        process.exit(1);
    }
    console.log(JSON.stringify(await queueTickets(ticketsDir, queueName)));
}

// Only run the CLI when invoked directly, not when imported by tests.
if (process.argv[1] === __filename) {
    main().catch((err) => {
        console.error(err);
        process.exit(1);
    });
}
