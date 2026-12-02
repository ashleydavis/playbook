#!/usr/bin/env bun
// Report the work the pb:next loop should act on, for every queue it drives.
//
// Usage (run with the state repo as the current working directory):
//   bun playbook/scripts/next-tickets.ts
//
// Prints a JSON object keyed by the three queues pb:next drives, each value the
// list of ticket IDs to act on in that queue. The keys are in the order pb:next
// processes them each turn (merge-queue, then todo, then in-progress: finish work
// nearest to done before starting new work):
//
//   merge-queue, in-progress: every ticket in the queue.
//   todo: only the actionable tickets (dependencies resolved), sorted by
//         **Priority:** ascending then ID, capped so that todo + in-progress
//         together never exceed the Max parallel jobs setting in config.md.
//
// There is no conflicts queue: merge conflicts are resolved while the merge train chains the tickets
// itself. A leftover conflicts/ directory in an old state repo is not read.
//
// A todo ticket locked to platforms (a `**Platforms:**` line) is actionable only
// on one of those platforms (process.platform), so it enters in-progress/ only
// on a machine that can work it. An unlocked ticket is actionable anywhere.
//
// A todo ticket is actionable only when every one of its dependencies is in done/
// (merged): tickets cannot start until their dependencies are merged. A dependency
// sitting anywhere else (todo, in-progress, human-review,
// merge-queue) or missing entirely leaves the ticket blocked. done/ is read only
// to resolve dependencies; it is not reported. human-review/ and backlog/ are
// neither driven nor read.
//
// The todo cap shares one budget with in-progress: todo is trimmed to the limit
// minus however many tickets are already in-progress (zero todo once they fill it).

import { readFile, readdir } from "node:fs/promises";
import { dirname, join } from "node:path";

import {
    compareTickets,
    parseDependsOn,
    parsePlatforms,
    parsePriority,
} from "./lib/ticket-meta";

// The queues pb:next drives, in the order it processes them each turn
// (finish work nearest to done before starting anything new). Reported in this
// key order.
export const QUEUES = [
    "merge-queue",
    "todo",
    "in-progress",
] as const;

export type ReportedQueue = (typeof QUEUES)[number];

export type NextTicketsReport = Record<ReportedQueue, string[]>;

//
// Reads the Max parallel jobs setting from the config table. Returns undefined
// when the table has no such row, or its value is not a whole number of at
// least one, so the CLI can report a config that sets no usable limit.
//
export function parseMaxParallelJobs(markdown: string): number | undefined {
    const row = /^\|\s*Max parallel jobs\s*\|\s*(\d+)\s*\|/mi.exec(markdown);
    if (!row) {
        return undefined;
    }
    const value = Number.parseInt(row[1], 10);
    if (!Number.isSafeInteger(value)) {
        return undefined;
    }
    if (value < 1) {
        return undefined;
    }
    return value;
}

//
// Reads a config file and returns its Max parallel jobs setting. The caller
// gives the path so the CLI can resolve it beside the script and the tests can
// read a fixture.
//
export async function readMaxParallelJobs(
    configPath: string,
): Promise<number | undefined> {
    const markdown = await readFile(configPath, "utf8");
    return parseMaxParallelJobs(markdown);
}

// List the ticket directory names in a queue, sorted. Returns [] if the queue
// directory does not exist.
async function listQueue(queueDir: string): Promise<string[]> {
    let entries;
    try {
        entries = await readdir(queueDir, { withFileTypes: true });
    } catch {
        return [];
    }
    return entries
        .filter((e) => e.isDirectory())
        .map((e) => e.name)
        .sort();
}

// Core logic: given the tickets/ directory, return the per-queue report.
// `ticketsDir` is the path to the state repo's `tickets/` directory.
// `platform` is the platform this machine runs on.
export async function nextTickets(
    ticketsDir: string,
    limit: number,
    platform: string = process.platform,
): Promise<NextTicketsReport> {
    const inProgress = await listQueue(join(ticketsDir, "in-progress"));
    const todoBudget = Math.max(0, limit - inProgress.length);

    const todoIds = await listQueue(join(ticketsDir, "todo"));
    const done = new Set(await listQueue(join(ticketsDir, "done")));

    const actionable: Array<{ id: string; priority: number }> = [];
    for (const id of todoIds) {
        let indexMd: string;
        try {
            indexMd = await readFile(
                join(ticketsDir, "todo", id, "index.md"),
                "utf8",
            );
        } catch {
            indexMd = "";
        }
        const deps = parseDependsOn(indexMd);
        const platforms = parsePlatforms(indexMd);
        if (
            deps.every((dep) => done.has(dep)) &&
            (platforms.length === 0 || platforms.includes(platform))
        ) {
            actionable.push({ id, priority: parsePriority(indexMd) });
        }
    }

    actionable.sort(compareTickets);
    const todoReady = actionable.slice(0, todoBudget).map((t) => t.id);

    return {
        "merge-queue": await listQueue(join(ticketsDir, "merge-queue")),
        todo: todoReady,
        "in-progress": inProgress,
    };
}

// Thin CLI wrapper. Not exercised by the unit tests.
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
    const configPath =
        process.env.PB_CONFIG ?? join(dirname(__filename), "..", "config.md");
    let maxParallelJobs: number | undefined;
    try {
        maxParallelJobs = await readMaxParallelJobs(configPath);
    }
    catch (error) {
        let reason: string;
        if (error instanceof Error) {
            reason = error.message;
        }
        else {
            reason = String(error);
        }
        console.error(`cannot read ${configPath}: ${reason}`);
        process.exit(1);
    }
    if (maxParallelJobs === undefined) {
        console.error(
            `${configPath} must set Max parallel jobs to a whole number of at least 1.`,
        );
        process.exit(1);
    }
    const report = await nextTickets(ticketsDir, maxParallelJobs);
    console.log(JSON.stringify(report));
}

// Only run the CLI when invoked directly, not when imported by tests.
if (process.argv[1] === __filename) {
    main().catch((err) => {
        console.error(err);
        process.exit(1);
    });
}
