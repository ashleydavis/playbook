#!/usr/bin/env bun
// Report the work the pb:next loop should act on, for every queue it drives.
//
// Usage (run with the state repo as the current working directory):
//   bun playbook/scripts/next-tickets.ts
//
// Prints a JSON object keyed by the lists pb:next drives, each value the ticket
// IDs to act on. The keys are in the order pb:next processes them each turn
// (merge-queue, then issues, then todo, then in-progress: finish work nearest to
// done before starting new work, and fix approved issues before other new work):
//
//   merge-queue, in-progress: every ticket in the queue.
//   issues-to-revise: issues the developer sent back with a note
//         (`**Approval:** revise`), sorted as todo is.
//   issues: the actionable issues the developer approved
//         (`**Approval:** approved`), sorted as todo is. An issue waiting for
//         approval is never reported.
//   todo: only the actionable tickets (dependencies resolved), sorted by
//         **Priority:** ascending then ID.
//
// issues-to-revise, issues and todo are capped, in that order, so that together
// with in-progress they never exceed the Max parallel jobs setting in config.md.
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
// A todo ticket therefore waits while approved issues fill the free slots.

import { readFile, readdir } from "node:fs/promises";
import { dirname, join } from "node:path";

import {
    compareTickets,
    parseApproval,
    parseDependsOn,
    parsePlatforms,
    parsePriority,
} from "./lib/ticket-meta";

// The queues pb:next drives, in the order it processes them each turn
// (finish work nearest to done before starting anything new). Reported in this
// key order.
export const QUEUES = [
    "merge-queue",
    "issues-to-revise",
    "issues",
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

//
// A ticket with the index.md text and priority that decide whether and when it
// is worked on.
//
interface CandidateTicket {
    id: string;
    priority: number;
    indexMd: string;
}

//
// Reads every ticket in a queue, sorted by priority then ID. A ticket whose
// index.md cannot be read gets empty text, so it is still listed.
//
async function readCandidates(
    ticketsDir: string,
    queue: string,
): Promise<CandidateTicket[]> {
    const candidates: CandidateTicket[] = [];
    for (const id of await listQueue(join(ticketsDir, queue))) {
        let indexMd: string;
        try {
            indexMd = await readFile(
                join(ticketsDir, queue, id, "index.md"),
                "utf8",
            );
        }
        catch {
            indexMd = "";
        }
        candidates.push({
            id,
            priority: parsePriority(indexMd),
            indexMd,
        });
    }
    return candidates.sort(compareTickets);
}

//
// Answers whether a ticket can start on this machine: every dependency is merged
// and it is not locked to other platforms.
//
function isActionable(
    indexMd: string,
    done: Set<string>,
    platform: string,
): boolean {
    const platforms = parsePlatforms(indexMd);
    if (platforms.length > 0 && !platforms.includes(platform)) {
        return false;
    }
    return parseDependsOn(indexMd).every((dependency) => done.has(dependency));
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
    const done = new Set(await listQueue(join(ticketsDir, "done")));
    let freeSlots = Math.max(0, limit - inProgress.length);

    //
    // Takes tickets for the free slots, in order, and uses those slots up.
    //
    function takeSlots(candidates: CandidateTicket[]): string[] {
        const taken = candidates.slice(0, freeSlots);
        freeSlots -= taken.length;
        return taken.map((candidate) => candidate.id);
    }

    const issues = await readCandidates(ticketsDir, "issues");
    const issuesToRevise = takeSlots(
        issues.filter((issue) => parseApproval(issue.indexMd) === "revise"),
    );
    const issuesReady = takeSlots(
        issues.filter(
            (issue) =>
                parseApproval(issue.indexMd) === "approved" &&
                isActionable(issue.indexMd, done, platform),
        ),
    );
    const todo = await readCandidates(ticketsDir, "todo");
    const todoReady = takeSlots(
        todo.filter((ticket) => isActionable(ticket.indexMd, done, platform)),
    );

    return {
        "merge-queue": await listQueue(join(ticketsDir, "merge-queue")),
        "issues-to-revise": issuesToRevise,
        issues: issuesReady,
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
