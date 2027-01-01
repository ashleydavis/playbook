// Unit tests for queueTickets() and isQueue() in queue-tickets.ts.
//
// Each test builds a throwaway tickets/ fixture under the OS temp dir and
// removes it again in afterEach. The CLI wrapper is not exercised here; the
// tests call the exported functions directly.

import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { isQueue, queueTickets } from "./queue-tickets";

let ticketsDir: string;
let root: string;

// Create a ticket directory with the fields readTicket parses.
async function makeTicket(
    queue: string,
    id: string,
    description: string,
    dependsOn: string[] = [],
    priority: number = 100,
): Promise<void> {
    const dir = join(ticketsDir, queue, id);
    await mkdir(dir, { recursive: true });
    let dependsLine = "";
    if (dependsOn.length > 0) {
        dependsLine = `**Depends on:** ${dependsOn.join(", ")}\n`;
    }
    await writeFile(
        join(dir, "index.md"),
        `# ${id}\n\n**ID:** ${id}\n${dependsLine}**Priority:** ${priority}\n\n${description}\n`,
    );
}

beforeEach(async () => {
    root = await mkdtemp(join(tmpdir(), "queue-tickets-test-"));
    ticketsDir = join(root, "tickets");
    await mkdir(ticketsDir, { recursive: true });
});

afterEach(async () => {
    await rm(root, { recursive: true, force: true });
});

describe("queueTickets()", () => {
    test("lists every ticket in the queue, with no display cap", async () => {
        for (let index = 1; index <= 7; index++) {
            await makeTicket("human-review", `auth-${index}`, `change ${index}`);
        }

        const report = await queueTickets(ticketsDir, "human-review");

        expect(report.count).toBe(7);
        expect(report.tickets).toHaveLength(7);
        expect(report.tickets.map((ticket) => ticket.id)).toEqual([
            "auth-1",
            "auth-2",
            "auth-3",
            "auth-4",
            "auth-5",
            "auth-6",
            "auth-7",
        ]);
    });

    test("includes each ticket's description and dependencies", async () => {
        await makeTicket("todo", "search-1", "add result ranking", [
            "auth-1",
            "auth-2",
        ]);

        const report = await queueTickets(ticketsDir, "todo");

        expect(report.tickets[0].description).toBe("add result ranking");
        expect(report.tickets[0].dependsOn).toEqual(["auth-1", "auth-2"]);
    });

    test("orders todo by priority then ID", async () => {
        await makeTicket("todo", "zebra-1", "third", [], 30);
        await makeTicket("todo", "alpha-1", "first", [], 10);
        await makeTicket("todo", "mike-1", "second", [], 20);

        const report = await queueTickets(ticketsDir, "todo");

        expect(report.tickets.map((ticket) => ticket.id)).toEqual([
            "alpha-1",
            "mike-1",
            "zebra-1",
        ]);
    });

    test("orders backlog by priority then ID", async () => {
        await makeTicket("backlog", "zebra-1", "second", [], 20);
        await makeTicket("backlog", "alpha-1", "first", [], 10);

        const report = await queueTickets(ticketsDir, "backlog");

        expect(report.tickets.map((ticket) => ticket.id)).toEqual([
            "alpha-1",
            "zebra-1",
        ]);
    });

    test("orders every other queue by ID", async () => {
        await makeTicket("merge-queue", "zebra-1", "second");
        await makeTicket("merge-queue", "alpha-1", "first");

        const report = await queueTickets(ticketsDir, "merge-queue");

        expect(report.tickets.map((ticket) => ticket.id)).toEqual([
            "alpha-1",
            "zebra-1",
        ]);
    });

    test("returns an empty list for a queue with no tickets", async () => {
        const report = await queueTickets(ticketsDir, "merge-queue");

        expect(report).toEqual({
            queue: "merge-queue",
            count: 0,
            tickets: [],
        });
    });
});

describe("isQueue()", () => {
    test("accepts a queue name", () => {
        expect(isQueue("todo")).toBe(true);
        expect(isQueue("aborted")).toBe(true);
        expect(isQueue("issues")).toBe(true);
    });

    test("rejects an unknown name", () => {
        expect(isQueue("not-a-queue")).toBe(false);
        expect(isQueue("../todo")).toBe(false);
    });
});
