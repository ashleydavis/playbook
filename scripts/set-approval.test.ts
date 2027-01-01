//
// Unit tests for set-approval.ts.
//
// Goal: an issue's approval is written once, in the right place, and only on an
// issue. Method: edit index.md text directly, and a throwaway tickets/ tree.
//

import { mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

import {
    ApprovalError,
    parseApprovalArg,
    setApproval,
    updateApproval,
} from "./set-approval";

let ticketsDir: string;

beforeEach(async () => {
    ticketsDir = await mkdtemp(join(tmpdir(), "set-approval-test-"));
});

afterEach(async () => {
    await rm(ticketsDir, { recursive: true, force: true });
});

describe("parseApprovalArg()", () => {
    test("accepts every approval", () => {
        expect(parseApprovalArg("pending")).toBe("pending");
        expect(parseApprovalArg("approved")).toBe("approved");
        expect(parseApprovalArg("revise")).toBe("revise");
    });

    test("rejects any other word", () => {
        expect(() => parseApprovalArg("yes")).toThrow(ApprovalError);
    });
});

describe("setApproval()", () => {
    test("replaces the line already there", () => {
        expect(setApproval("**ID:** a-1\n**Approval:** pending\n", "approved")).toBe(
            "**ID:** a-1\n**Approval:** approved\n",
        );
    });

    test("inserts after Type", () => {
        expect(setApproval("**ID:** a-1\n**Type:** Fix\n\nText\n", "pending")).toBe(
            "**ID:** a-1\n**Type:** Fix\n**Approval:** pending\n\nText\n",
        );
    });

    test("inserts after ID when there is no Type", () => {
        expect(setApproval("**ID:** a-1\n\nText\n", "pending")).toBe(
            "**ID:** a-1\n**Approval:** pending\n\nText\n",
        );
    });

    test("goes first when the ticket has no fields", () => {
        expect(setApproval("Text\n", "revise")).toBe("**Approval:** revise\nText\n");
    });
});

describe("updateApproval()", () => {
    test("writes the approval into the issue", async () => {
        const issueDir = join(ticketsDir, "issues", "bug-1");
        await mkdir(issueDir, { recursive: true });
        await writeFile(join(issueDir, "index.md"), "**ID:** bug-1\n");

        await updateApproval("bug-1", "approved", ticketsDir);

        expect(await readFile(join(issueDir, "index.md"), "utf8")).toBe(
            "**ID:** bug-1\n**Approval:** approved\n",
        );
    });

    test("refuses a ticket that is not in issues/", async () => {
        await mkdir(join(ticketsDir, "todo", "bug-1"), { recursive: true });
        await expect(updateApproval("bug-1", "approved", ticketsDir)).rejects.toThrow(
            ApprovalError,
        );
    });
});
