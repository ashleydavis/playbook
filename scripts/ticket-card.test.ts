// Unit tests for ticket-card.ts: the precomputed pb:review render card
// (title, test plan, evidence pass, results, screenshots, videos, tailored menu).

import { mkdtemp, mkdir, writeFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { formatCard, gatherCard, strikeOut, type TicketCard } from "./ticket-card";

let dir: string;
let ticketsDir: string;

async function makeTicket(
    id: string,
    body: string,
    opts: {
        screenshots?: string[];
        results?: Record<string, string>;
        platforms?: string;
        videos?: string[];
        noVideo?: string;
    } = {},
): Promise<void> {
    const tdir = join(ticketsDir, "human-review", id);
    await mkdir(tdir, { recursive: true });
    const platformsLine =
        opts.platforms !== undefined ? `**Platforms:** ${opts.platforms}\n` : "";
    await writeFile(
        join(tdir, "index.md"),
        `# ${id}: a title\n\n**ID:** ${id}\n${platformsLine}\n${body}\n`,
    );
    await writeFile(
        join(tdir, "detail.md"),
        `# ${id}: a real title\n\n## Description\nThe lead description.\n\n### Root cause\nHidden analysis.\n\n## Test Plan\nUnit and e2e.\n\n## History\n- made\n`,
    );
    if (opts.results) {
        const pass = join(tdir, "evidence", "review-1");
        await mkdir(pass, { recursive: true });
        for (const [check, line] of Object.entries(opts.results)) {
            await writeFile(join(pass, `${check}.txt`), `running\n${line}\n`);
        }
    }
    if (opts.screenshots) {
        const ss = join(tdir, "evidence", "implementation-1", "screenshots");
        await mkdir(ss, { recursive: true });
        for (const name of opts.screenshots) {
            // A name may carry subfolders (e.g. "light/01.png"), so create the
            // parent dir before writing the file.
            const file = join(ss, name);
            await mkdir(join(file, ".."), { recursive: true });
            await writeFile(file, "png");
        }
    }
    if (opts.videos) {
        const videosDir = join(tdir, "evidence", "implementation-1", "videos");
        await mkdir(videosDir, { recursive: true });
        for (const name of opts.videos) {
            await writeFile(join(videosDir, name), "mp4");
        }
    }
    if (opts.noVideo !== undefined) {
        const pass = join(tdir, "evidence", "implementation-1");
        await mkdir(pass, { recursive: true });
        await writeFile(join(pass, "no-video.txt"), opts.noVideo);
    }
}

beforeAll(async () => {
    dir = await mkdtemp(join(tmpdir(), "ticket-card-test-"));
    ticketsDir = join(dir, "tickets");
    await makeTicket("b-1", "second ticket");
    await makeTicket("d-1", "locked ticket", { platforms: "linux, darwin" });
    await makeTicket("a-1", "first ticket", {
        screenshots: ["light.png", "dark.png"],
        results: { unit: "EXIT=0", e2e: "396 passed" },
    });
    await makeTicket("c-1", "nested-screenshot ticket", {
        screenshots: [
            "light/01.png",
            "light/02.png",
            "dark/01.png",
            "dark/02.png",
        ],
    });
    await makeTicket("video-1", "ticket with a video", {
        screenshots: ["after-list-dark.png"],
        videos: ["drag-divider.mp4", "notes.txt"],
    });
    await makeTicket("reason-1", "ticket with no video and a reason", {
        screenshots: ["after-list-dark.png"],
        noVideo: "The ticket changes only a label.\nNothing moves.\n",
    });
    await makeTicket("empty-1", "ticket with an empty reason", {
        noVideo: "\n",
    });
    // A directory in the reason file's place makes reading it fail.
    await makeTicket("unreadable-1", "ticket with an unreadable reason");
    await mkdir(
        join(ticketsDir, "human-review", "unreadable-1", "evidence", "implementation-1", "no-video.txt"),
        { recursive: true },
    );
});

afterAll(async () => {
    await rm(dir, { recursive: true, force: true });
});

describe("gatherCard", () => {
    test("captures title, evidence pass, results, screenshots, and a tailored menu", async () => {
        const card = await gatherCard(ticketsDir, "human-review", "a-1");
        expect(card.title).toBe("a-1: a real title");
        // Description is the lead prose only; the "### Root cause" subsection is cut.
        expect(card.description).toBe("The lead description.");
        expect(card.testPlan).toContain("Unit and e2e");
        expect(card.latestReview).toBe("review-1");
        expect(card.latestImplementation).toBe("implementation-1");
        expect(card.testResults.unit).toBe("EXIT=0");
        expect(card.testResults.e2e).toBe("396 passed");
        expect(card.screenshots).toHaveLength(2);
        // No project branch for a temp fixture: file list unknown, so the menu
        // keeps the doc + run options rather than hiding them.
        expect(card.changedFilesKnown).toBe(false);
        const keys = card.inspect.map((o) => o.key);
        expect(keys).toContain("screenshots");
        expect(keys).toContain("code-diff");
        expect(keys).toContain("doc-diff");
    });

    test("a ticket with no screenshots drops the screenshots option", async () => {
        const card = await gatherCard(ticketsDir, "human-review", "b-1");
        expect(card.screenshots).toHaveLength(0);
        expect(card.inspect.map((o) => o.key)).not.toContain("screenshots");
    });

    test("finds screenshots nested in subfolders (light/, dark/)", async () => {
        const card = await gatherCard(ticketsDir, "human-review", "c-1");
        expect(card.screenshots).toHaveLength(4);
        expect(card.inspect.map((o) => o.key)).toContain("screenshots");
        // The reported directory is the screenshots/ root, not a subfolder.
        const out = formatCard("c-1", card);
        expect(out).toMatch(/Screenshots: 4 \(in .*\/screenshots\)$/m);
    });

    test("lists the video second, after the screenshots, when there is one", async () => {
        const card = await gatherCard(ticketsDir, "human-review", "video-1");
        expect(card.videos).toHaveLength(1);
        expect(card.noVideoReason).toBeNull();
        const out = formatCard("video-1", card);
        expect(out).toMatch(/^Videos: 1 \(in .*\/implementation-1\/videos\)$/m);
        expect(out).toMatch(/^1\. Show the screenshots$/m);
        expect(out).toMatch(/^2\. Show the video$/m);
        expect(out).toMatch(/^3\. Run it by hand/m);
    });

    test("strikes the video out and gives the recorded reason when there is none", async () => {
        const card = await gatherCard(ticketsDir, "human-review", "reason-1");
        expect(card.videos).toEqual([]);
        expect(card.noVideoReason).toBe("The ticket changes only a label. Nothing moves.");
        const lines = formatCard("reason-1", card).split("\n");
        expect(lines).toContain("Videos: none. The ticket changes only a label. Nothing moves.");
        expect(lines).toContain("1. Show the screenshots");
        expect(lines).toContain(`2. ${strikeOut("Show the video")}`);
        expect(lines).not.toContain("2. Show the video");
        expect(lines).toContain("3. Run it by hand (I show you how)");
    });

    test("says a ticket with no video and no reason was built before videos", async () => {
        const card = await gatherCard(ticketsDir, "human-review", "a-1");
        expect(card.noVideoReason).toBe("This ticket was built before Playbook recorded videos.");
        expect(formatCard("a-1", card)).toContain(`2. ${strikeOut("Show the video")}`);
    });

    test("lists the video first when the ticket has no screenshots", async () => {
        const card = await gatherCard(ticketsDir, "human-review", "b-1");
        expect(card.noVideoReason).toBe("This ticket was built before Playbook recorded videos.");
        const out = formatCard("b-1", card);
        expect(out).toContain(`1. ${strikeOut("Show the video")}`);
        expect(out).toMatch(/^2\. Run it by hand/m);
    });

    test("reports a reason file that is empty or cannot be read", async () => {
        const empty = await gatherCard(ticketsDir, "human-review", "empty-1");
        expect(empty.noVideoReason).toMatch(/^The reason was not recorded: .*no-video\.txt is empty\.$/);
        const unreadable = await gatherCard(ticketsDir, "human-review", "unreadable-1");
        expect(unreadable.noVideoReason).toMatch(/^The reason could not be read from .*EISDIR/);
    });

    test("reads the platforms from index.md, empty when not locked", async () => {
        const locked = await gatherCard(ticketsDir, "human-review", "d-1");
        expect(locked.platforms).toEqual(["linux", "darwin"]);
        const unlocked = await gatherCard(ticketsDir, "human-review", "b-1");
        expect(unlocked.platforms).toEqual([]);
    });
});

describe("strikeOut", () => {
    test("puts the combining stroke after every character, spaces included", () => {
        expect(strikeOut("a b")).toBe("a\u0336 \u0336b\u0336");
        expect(strikeOut("")).toBe("");
    });
});

describe("formatCard", () => {
    const baseCard: TicketCard = {
        title: "a-1: a real title",
        description: "The lead description.",
        platforms: [],
        changedFiles: [],
        changedFilesKnown: false,
        docsChanged: [],
        latestImplementation: "implementation-1",
        latestReview: "review-1",
        testResults: { unit: "EXIT=0" },
        screenshots: ["light.png", "dark.png"],
        videos: [],
        noVideoReason: "The ticket changes only a label.",
        testPlan: "Unit and e2e.",
        commit: null,
        worktree: { path: null, head: null, headMatchesCommit: false },
        paths: { detail: "d/detail.md", evidenceDir: "d/evidence" },
        inspect: [
            { key: "screenshots", label: "Show screenshots" },
            { key: "code-diff", label: "Show code diff" },
        ],
    };

    test("renders title, evidence pass, results, screenshots, and a numbered menu", () => {
        const out = formatCard("a-1", baseCard);
        expect(out).toContain("a-1: a real title");
        expect(out).toContain("Description:");
        expect(out).toContain("The lead description.");
        expect(out).toContain("Changed files: (unknown)");
        expect(out).toContain("Latest evidence pass: implementation-1 / review-1");
        expect(out).toContain("unit: EXIT=0");
        expect(out).toContain("Test plan:");
        // The card shows a screenshot count, not every path.
        expect(out).toContain("Screenshots: 2");
        expect(out).not.toContain("Screenshots:\n");
        expect(out).toContain("Inspect menu:");
        expect(out).toContain("1. Show screenshots");
        expect(out).toContain("2. Show code diff");
    });

    test("shows Platforms: any when the ticket is not locked", () => {
        expect(formatCard("a-1", baseCard)).toContain("Platforms: any");
    });

    test("shows the platforms a locked ticket is limited to", () => {
        const out = formatCard("a-1", { ...baseCard, platforms: ["linux", "darwin"] });
        expect(out).toContain("Platforms: linux, darwin");
    });

    test("falls back to the id when the card has no title", () => {
        const out = formatCard("a-1", { ...baseCard, title: "" });
        expect(out.split("\n")[0]).toBe("a-1");
    });

    test("omits the Description block when the card has no description", () => {
        const out = formatCard("a-1", { ...baseCard, description: null });
        expect(out).not.toContain("Description:");
    });

    test("shows a changed-file count with a code/docs split, not the list", () => {
        const out = formatCard("a-1", {
            ...baseCard,
            changedFiles: ["src/a.ts", "src/b.ts", "docs/x.md"],
            docsChanged: ["docs/x.md"],
        });
        expect(out).toContain("Changed files: 3 (2 code, 1 docs)");
        expect(out).not.toContain("  src/a.ts");
    });

    test("names the worktree as the place to run/launch/diff when HEAD matches the commit", () => {
        const out = formatCard("a-1", {
            ...baseCard,
            commit: "abc123",
            worktree: {
                path: "/repo/project/worktrees/a-1",
                head: "abc123",
                headMatchesCommit: true,
            },
        });
        expect(out).toContain(
            "Worktree (run / launch / diff from HERE, never project/): /repo/project/worktrees/a-1",
        );
        expect(out).not.toContain("WARNING");
    });

    test("warns, not silently degrades, when no worktree exists for the ticket", () => {
        const out = formatCard("a-1", {
            ...baseCard,
            commit: "abc123",
            worktree: { path: null, head: null, headMatchesCommit: false },
        });
        expect(out).toContain("WARNING: no worktree found at project/worktrees/a-1");
        expect(out).toContain("Do NOT launch project/ as a substitute");
    });

    test("warns when the worktree HEAD does not match the ticket commit", () => {
        const out = formatCard("a-1", {
            ...baseCard,
            commit: "abc123",
            worktree: {
                path: "/repo/project/worktrees/a-1",
                head: "def456",
                headMatchesCommit: false,
            },
        });
        expect(out).toContain(
            "WARNING: the worktree's HEAD does not match the ticket commit abc123",
        );
        expect(out).toContain("Never fall back to project/");
    });
});
