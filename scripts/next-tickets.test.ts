// Unit tests for the core nextTickets() logic in next-tickets.ts.
//
// Run with: npm test (Jest via ts-jest, ESM).
//
// Each test builds a throwaway tickets/ fixture under the OS temp dir and
// removes it again in afterEach. The CLI wrapper in next-tickets.ts is
// intentionally not exercised here; we call the exported nextTickets() function
// directly.

import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { nextTickets, parseMaxParallelJobs, readMaxParallelJobs } from "./next-tickets";

let ticketsDir: string;
let root: string;

// Create a ticket directory `id` in `queue` with an index.md listing `deps`.
// Pass optional priority in index.md via the priority argument.
async function makeTicket(
    queue: string,
    id: string,
    deps: string[] | null = null,
    priority?: number,
): Promise<void> {
    const dir = join(ticketsDir, queue, id);
    await mkdir(dir, { recursive: true });
    const dependsLine =
        deps === null ? "" : `**Depends on:** ${deps.join(", ")}\n`;
    const priorityLine =
        priority !== undefined ? `**Priority:** ${priority}\n` : "";
    await writeFile(
        join(dir, "index.md"),
        `# ${id}\n\n**ID:** ${id}\n${dependsLine}${priorityLine}`,
    );
}

beforeEach(async () => {
    root = await mkdtemp(join(tmpdir(), "next-tickets-test-"));
    ticketsDir = join(root, "tickets");
    await mkdir(ticketsDir, { recursive: true });
});

afterEach(async () => {
    await rm(root, { recursive: true, force: true });
});

describe("nextTickets()", () => {
    test("returns every list as an empty array for an empty tickets/", async () => {
        expect(await nextTickets(ticketsDir, 10)).toEqual({
            "merge-queue": [],
            "issues-to-revise": [],
            issues: [],
            todo: [],
            "in-progress": [],
        });
    });

    test("lists merge-queue and in-progress in full, sorted", async () => {
        await makeTicket("merge-queue", "auth-5");
        await makeTicket("in-progress", "infra-2");

        const report = await nextTickets(ticketsDir, 10);
        expect(report["merge-queue"]).toEqual(["auth-5"]);
        expect(report["in-progress"]).toEqual(["infra-2"]);
        expect(report.todo).toEqual([]);
    });

    test("keys are in the order pb:next processes the queues", async () => {
        expect(Object.keys(await nextTickets(ticketsDir, 10))).toEqual([
            "merge-queue",
            "issues-to-revise",
            "issues",
            "todo",
            "in-progress",
        ]);
    });

    test("ignores a leftover conflicts/ directory", async () => {
        await makeTicket("conflicts", "old-1");
        await makeTicket("todo", "a-1");

        const report = await nextTickets(ticketsDir, 2);
        expect(report).toEqual({
            "merge-queue": [],
            "issues-to-revise": [],
            issues: [],
            todo: ["a-1"],
            "in-progress": [],
        });
    });

    test("todo lists actionable tickets sorted by priority then ID", async () => {
        await makeTicket("todo", "auth-1", null, 50);
        await makeTicket("todo", "auth-9", null, 10);
        await makeTicket("todo", "search-1", null, 100);

        expect((await nextTickets(ticketsDir, 10)).todo).toEqual([
            "auth-9",
            "auth-1",
            "search-1",
        ]);
    });

    test("todo lists only actionable tickets (deps merged), sorted by ID when priority ties", async () => {
        await makeTicket("done", "merged-9"); // a merged dependency
        await makeTicket("todo", "auth-1");
        await makeTicket("todo", "auth-2", ["auth-1"]); // dep only in todo -> blocked
        await makeTicket("todo", "auth-3", ["merged-9"]); // dep in done/ -> ready
        await makeTicket("todo", "search-1");

        expect((await nextTickets(ticketsDir, 10)).todo).toEqual([
            "auth-1",
            "auth-3",
            "search-1",
        ]);
    });

    test("a todo ticket is blocked unless every dependency is in done/", async () => {
        await makeTicket("done", "dep-ok");
        await makeTicket("todo", "feat-1");
        await makeTicket("todo", "feat-2", ["dep-ok"]); // only dep is merged -> ready
        await makeTicket("todo", "feat-3", ["dep-ok", "gone-9"]); // gone-9 not merged -> blocked

        expect((await nextTickets(ticketsDir, 10)).todo).toEqual(["feat-1", "feat-2"]);
    });

    test("a dependency in-progress (not yet merged) keeps the dependent blocked", async () => {
        await makeTicket("in-progress", "dep-1");
        await makeTicket("todo", "child-1", ["dep-1"]);

        expect((await nextTickets(ticketsDir, 10)).todo).toEqual([]);
    });

    test("the limit caps todo but not merge-queue", async () => {
        await makeTicket("todo", "a-1");
        await makeTicket("todo", "b-1");
        await makeTicket("todo", "c-1");
        await makeTicket("merge-queue", "m-1");
        await makeTicket("merge-queue", "m-2");

        const report = await nextTickets(ticketsDir, 2);
        expect(report.todo).toEqual(["a-1", "b-1"]);
        expect(report["merge-queue"]).toEqual(["m-1", "m-2"]);
    });

    test("todo and in-progress share the limit budget", async () => {
        // limit 3, with 2 already in-progress, leaves room for only 1 todo.
        await makeTicket("in-progress", "ip-1");
        await makeTicket("in-progress", "ip-2");
        await makeTicket("todo", "t-1");
        await makeTicket("todo", "t-2");
        await makeTicket("todo", "t-3");

        const report = await nextTickets(ticketsDir, 3);
        expect(report["in-progress"]).toEqual(["ip-1", "ip-2"]);
        expect(report.todo).toEqual(["t-1"]);
    });

    test("todo is empty once in-progress already fills the limit", async () => {
        await makeTicket("in-progress", "ip-1");
        await makeTicket("in-progress", "ip-2");
        await makeTicket("todo", "t-1");

        const report = await nextTickets(ticketsDir, 2);
        expect(report.todo).toEqual([]);
        expect(report["in-progress"]).toEqual(["ip-1", "ip-2"]);
    });

    test("ignores files and only counts ticket directories", async () => {
        await makeTicket("todo", "real-1");
        await writeFile(join(ticketsDir, "todo", "stray.txt"), "noise\n");

        expect((await nextTickets(ticketsDir, 10)).todo).toEqual(["real-1"]);
    });

    test("admits an unlocked ticket on any platform", async () => {
        await makeTicket("todo", "free-1");

        expect((await nextTickets(ticketsDir, 10, "linux")).todo).toEqual(["free-1"]);
        expect((await nextTickets(ticketsDir, 10, "darwin")).todo).toEqual(["free-1"]);
    });

    test("admits a ticket locked to this platform, skips one locked elsewhere", async () => {
        await makeLockedTicket("here-1", "linux, darwin");
        await makeLockedTicket("there-1", "win32");

        expect((await nextTickets(ticketsDir, 10, "darwin")).todo).toEqual(["here-1"]);
    });

    test("a ticket locked elsewhere does not use up the limit", async () => {
        await makeLockedTicket("a-1", "win32");
        await makeTicket("todo", "b-1");

        expect((await nextTickets(ticketsDir, 1, "linux")).todo).toEqual(["b-1"]);
    });
});

describe("parseMaxParallelJobs()", () => {
    test("reads the setting from the config table", () => {
        const markdown =
            "| Setting | Value |\n| --- | --- |\n| Max parallel jobs | 3 | the limit |\n";
        expect(parseMaxParallelJobs(markdown)).toBe(3);
    });

    test("matches the setting name in any case", () => {
        expect(parseMaxParallelJobs("| max parallel jobs | 5 |")).toBe(5);
    });

    test("returns undefined when the setting is absent", () => {
        expect(parseMaxParallelJobs("| Setting | Value |\n")).toBeUndefined();
    });

    test("rejects zero", () => {
        expect(parseMaxParallelJobs("| Max parallel jobs | 0 |")).toBeUndefined();
    });

    test("rejects a value that is not a number", () => {
        expect(
            parseMaxParallelJobs("| Max parallel jobs | many |"),
        ).toBeUndefined();
    });
});

describe("readMaxParallelJobs()", () => {
    test("reads the setting from a config file", async () => {
        const configPath = join(root, "config.md");
        await writeFile(configPath, "| Max parallel jobs | 4 |\n");

        expect(await readMaxParallelJobs(configPath)).toBe(4);
    });
});

// Create a todo ticket locked to `platforms` (the raw `**Platforms:**` value).
async function makeLockedTicket(id: string, platforms: string): Promise<void> {
    const dir = join(ticketsDir, "todo", id);
    await mkdir(dir, { recursive: true });
    await writeFile(
        join(dir, "index.md"),
        `# ${id}\n\n**ID:** ${id}\n**Platforms:** ${platforms}\n`,
    );
}

//
// Writes an issue with the given extra index.md lines, such as its approval.
//
async function makeIssue(id: string, lines: string[]): Promise<void> {
    const issueDir = join(ticketsDir, "issues", id);
    await mkdir(issueDir, { recursive: true });
    await writeFile(
        join(issueDir, "index.md"),
        [`# ${id}`, "", `**ID:** ${id}`, ...lines, ""].join("\n"),
    );
}

//
// Goal: only what the developer approved or sent back is worked on, and it comes
// before todo/. Method: build issues/ and todo/ on disk and read the report.
//
describe("nextTickets() issues", () => {
    test("leaves out an issue waiting for approval", async () => {
        await makeIssue("bug-1", ["**Approval:** pending"]);
        await makeIssue("bug-2", []);

        const report = await nextTickets(ticketsDir, 10);
        expect(report.issues).toEqual([]);
        expect(report["issues-to-revise"]).toEqual([]);
    });

    test("fills the free slots with revisions, then approved issues, then todo", async () => {
        await makeTicket("in-progress", "busy-1");
        await makeTicket("todo", "a-1", null, 1);
        await makeTicket("todo", "a-2", null, 2);
        await makeIssue("bug-1", ["**Approval:** approved"]);
        await makeIssue("bug-2", ["**Approval:** approved", "**Priority:** 5"]);
        await makeIssue("bug-3", ["**Approval:** revise"]);

        const report = await nextTickets(ticketsDir, 5);
        expect(report["issues-to-revise"]).toEqual(["bug-3"]);
        expect(report.issues).toEqual(["bug-2", "bug-1"]);
        expect(report.todo).toEqual(["a-1"]);
    });

    test("reports no todo ticket when issues take every free slot", async () => {
        await makeTicket("todo", "a-1");
        await makeIssue("bug-1", ["**Approval:** approved"]);
        await makeIssue("bug-2", ["**Approval:** approved"]);

        const report = await nextTickets(ticketsDir, 1);
        expect(report.issues).toEqual(["bug-1"]);
        expect(report.todo).toEqual([]);
    });

    test("holds back an approved issue that cannot start here", async () => {
        await makeIssue("bug-1", ["**Approval:** approved", "**Depends on:** gone-1"]);
        await makeIssue("bug-2", ["**Approval:** approved", "**Platforms:** win32"]);

        expect((await nextTickets(ticketsDir, 10, "linux")).issues).toEqual([]);
        expect((await nextTickets(ticketsDir, 10, "win32")).issues).toEqual(["bug-2"]);
    });
});
