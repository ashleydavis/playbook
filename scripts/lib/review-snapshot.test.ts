// Unit tests for the shared review-snapshot builders: snapshotQueue,
// buildSnapshot, and writeSnapshot.

import { mkdtemp, mkdir, readFile, writeFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { buildSnapshot, snapshotQueue, writeSnapshot } from "./review-snapshot";

let dir: string;
let ticketsDir: string;

async function makeTicket(
    id: string,
    body: string,
    opts: { priority?: number } = {},
): Promise<void> {
    const tdir = join(ticketsDir, "human-review", id);
    await mkdir(tdir, { recursive: true });
    const priority =
        opts.priority !== undefined ? `**Priority:** ${opts.priority}\n` : "";
    await writeFile(
        join(tdir, "index.md"),
        `# ${id}: a title\n\n**ID:** ${id}\n${priority}\n${body}\n`,
    );
    await writeFile(
        join(tdir, "detail.md"),
        `# ${id}: a real title\n\n## Test Plan\nUnit and e2e.\n\n## History\n- made\n`,
    );
}

beforeAll(async () => {
    dir = await mkdtemp(join(tmpdir(), "review-snapshot-test-"));
    ticketsDir = join(dir, "tickets");
    await makeTicket("b-1", "second ticket", { priority: 50 });
    await makeTicket("a-1", "first ticket", { priority: 10 });
});

afterAll(async () => {
    await rm(dir, { recursive: true, force: true });
});

describe("snapshotQueue / buildSnapshot", () => {
    test("orders by priority then id, each row unchecked with a card", async () => {
        const rows = await snapshotQueue(ticketsDir, "human-review");
        expect(rows.map((r) => r.id)).toEqual(["a-1", "b-1"]);
        expect(rows.every((r) => r.checked === false)).toBe(true);
        expect(rows.every((r) => r.card !== undefined)).toBe(true);
    });

    test("buildSnapshot records the queue and its tickets", async () => {
        const snapshot = await buildSnapshot(ticketsDir, "human-review");
        expect(snapshot.queue).toBe("human-review");
        expect(snapshot.tickets).toHaveLength(2);
    });

    test("lists only the issues waiting for approval", async () => {
        const lines = ["**Approval:** pending", "**Approval:** approved", "**Approval:** revise", ""];
        for (const [index, line] of lines.entries()) {
            const issueDir = join(ticketsDir, "issues", `bug-${index}`);
            await mkdir(issueDir, { recursive: true });
            await writeFile(join(issueDir, "index.md"), `**ID:** bug-${index}\n${line}\n\nA bug.\n`);
        }

        const rows = await snapshotQueue(ticketsDir, "issues");
        expect(rows.map((row) => row.id)).toEqual(["bug-0", "bug-3"]);
    });
});

describe("writeSnapshot", () => {
    test("writes readable JSON", async () => {
        const path = join(dir, "snap.json");
        const snapshot = {
            queue: "human-review",
            tickets: [{ id: "a-1", description: "first" }],
        };
        await writeSnapshot(path, snapshot);
        const onDisk = JSON.parse(await readFile(path, "utf8"));
        expect(onDisk).toEqual(snapshot);
        expect(onDisk.tickets[0].id).toBe("a-1");
    });
});
