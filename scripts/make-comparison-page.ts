#!/usr/bin/env bun
// Make a pass's comparison page: the static HTML pages that show each before
// screenshot beside its after. See docs/screenshots.md.
//
// Usage (run with the state repo as the current working directory):
//   bun ../scripts/make-comparison-page.ts <evidence pass directory>
//
// The pass directory (tickets/<queue>/<id>/evidence/implementation-N) holds
// screenshots/ and comparison-summary.json. The pages are written to its
// comparison/ directory, replacing any already there. Their layout is in
// templates/comparison-page/, so a change to how they look is made there.
//
// The functions that build the HTML are exported and unit-tested in
// make-comparison-page.test.ts. makeComparisonPage() touches the disk and is
// covered by smoke-make-comparison-page.sh.

import { mkdir, readFile, readdir, rm, writeFile } from "node:fs/promises";
import { basename, dirname, join, resolve } from "node:path";

const TEMPLATES_DIR = join(
    dirname(__filename),
    "..",
    "templates",
    "comparison-page",
);

// The style sheet both full window pages link to.
const STYLE_SHEET = "viewer.css";

export type Side = "before" | "after";

const SIDE_LABELS: Record<Side, string> = { before: "Before", after: "After" };

// One thing for the developer to check, and the pairs that show it.
export interface LookForItem {
    what: string;
    check: string;
    pairs: string[];
}

// The text at the top of the thumbnails page, from comparison-summary.json.
export interface Summary {
    purpose: string;
    rejections: string[];
    lookFor: LookForItem[];
}

// A view's screenshots. At least one side is present.
export interface Pair {
    name: string;
    before: boolean;
    after: boolean;
}

// The three page templates, as text.
export interface PageTemplates {
    thumbnails: string;
    comparison: string;
    screenshot: string;
}

// Escape text for use in HTML content and in double-quoted attributes.
export function escapeHtml(text: string): string {
    return text
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;");
}

// Replace each {{name}} in a template. Throws when the template has a name with
// no value, or a value has no place in the template, so a mismatch between the
// two never reaches a page.
export function fillTemplate(
    template: string,
    values: Record<string, string>,
): string {
    const used = new Set<string>();
    const filled = template.replace(/\{\{(\w+)\}\}/g, (_, name: string) => {
        if (!Object.hasOwn(values, name)) {
            throw new Error(`The template uses {{${name}}}, which has no value.`);
        }
        used.add(name);
        return values[name];
    });
    for (const name of Object.keys(values)) {
        if (!used.has(name)) {
            throw new Error(`The template has no {{${name}}} to fill in.`);
        }
    }
    return filled;
}

// Check that parsed JSON is a Summary, and return it as one. Throws with the
// field that is wrong.
export function parseSummary(json: string): Summary {
    const data = JSON.parse(json);
    const isText = (value: unknown) =>
        typeof value === "string" && value.trim() !== "";
    const isTextList = (value: unknown) =>
        Array.isArray(value) && value.every(isText);
    if (!isText(data?.purpose)) {
        throw new Error("comparison-summary.json: purpose must be text.");
    }
    if (!isTextList(data.rejections)) {
        throw new Error(
            "comparison-summary.json: rejections must be a list of text, empty when there are none.",
        );
    }
    if (!Array.isArray(data.lookFor) || data.lookFor.length === 0) {
        throw new Error(
            "comparison-summary.json: lookFor must be a list with at least one item.",
        );
    }
    for (const item of data.lookFor) {
        if (!isText(item?.what) || !isText(item.check) || !isTextList(item.pairs)) {
            throw new Error(
                "comparison-summary.json: each lookFor item needs what (text), check (text) and pairs (a list of pair names).",
            );
        }
    }
    return data;
}

// The mode a pair's name ends with, or "" when it has none.
function pairMode(name: string): string {
    return name.match(/-(dark|light)$/)?.[1] ?? "";
}

// Dark first, then light, then pairs with no mode.
const MODE_ORDER = ["dark", "light", ""];

// Group screenshot file names into pairs, in the order the pages show them: by
// mode, then by name. Throws on a file that is not named as docs/screenshots.md
// says.
export function buildPairs(fileNames: string[]): Pair[] {
    const pairs = new Map<string, Pair>();
    for (const fileName of fileNames) {
        const match = fileName.match(/^(before|after)-(.+)\.png$/);
        if (!match) {
            throw new Error(
                `screenshots/${fileName} is not named before-<name>.png or after-<name>.png. Rename it as docs/screenshots.md says.`,
            );
        }
        const [, side, name] = match;
        const pair = pairs.get(name) ?? { name, before: false, after: false };
        pair[side as Side] = true;
        pairs.set(name, pair);
    }
    return [...pairs.values()].sort(
        (a, b) =>
            MODE_ORDER.indexOf(pairMode(a.name)) -
                MODE_ORDER.indexOf(pairMode(b.name)) ||
            a.name.localeCompare(b.name),
    );
}

function pageLink(name: string): string {
    return `${encodeURIComponent(name)}.html`;
}

function imagePath(name: string): string {
    return `../screenshots/${encodeURIComponent(name)}.png`;
}

// A Previous or Next button, greyed out when there is no page to go to.
function navButton(text: string, target: string | undefined): string {
    if (!target) {
        return `<span class="button off">${text}</span>`;
    }
    return `<a class="button" href="${pageLink(target)}" title="${escapeHtml(target)}">${text}</a>`;
}

// One labelled screenshot, or a box saying it is missing. With a link, the
// whole side is clickable. Spans only, because a thumbnail sits inside a link.
function sideHtml(pair: Pair, side: Side, link: string | undefined): string {
    const label = `<span class="label ${side}">${SIDE_LABELS[side]}</span>`;
    if (!pair[side]) {
        return `<span class="side"><span class="caption">${label}</span><span class="missing">No ${side} screenshot</span></span>`;
    }
    const name = `${side}-${pair.name}`;
    const content = `<span class="caption">${label}<span class="file">${escapeHtml(name)}.png</span></span><img src="${imagePath(name)}" alt="${SIDE_LABELS[side]}: ${escapeHtml(pair.name)}">`;
    if (!link) {
        return `<span class="side">${content}</span>`;
    }
    return `<a class="side" href="${link}">${content}</a>`;
}

function rejectionsHtml(rejections: string[]): string {
    if (rejections.length === 0) {
        return "<p>None</p>";
    }
    const items = rejections.map((text) => `<li>${escapeHtml(text)}</li>`);
    return `<ul>\n${items.join("\n")}\n</ul>`;
}

function lookForHtml(lookFor: LookForItem[], pairs: Pair[]): string {
    const known = new Set(pairs.map((pair) => pair.name));
    const items = lookFor.map((item) => {
        const links = item.pairs.map((name) => {
            if (!known.has(name)) {
                throw new Error(
                    `comparison-summary.json: "${item.what}" names the pair "${name}", which has no screenshot.`,
                );
            }
            return `<a href="${pageLink(name)}">${escapeHtml(name)}</a>`;
        });
        const text = `<b>${escapeHtml(item.what)}:</b> ${escapeHtml(item.check)}`;
        if (links.length === 0) {
            return `<li>${text}</li>`;
        }
        return `<li>${text} ${links.join(", ")}</li>`;
    });
    return `<ul>\n${items.join("\n")}\n</ul>`;
}

// The cards, under a heading for each mode when any pair has a mode.
function thumbnailsHtml(pairs: Pair[]): string {
    const headings: Record<string, string> = {
        dark: "<h2>Dark mode</h2>\n",
        light: "<h2>Light mode</h2>\n",
        "": "<h2>Other</h2>\n",
    };
    const hasModes = pairs.some((pair) => pairMode(pair.name) !== "");
    const groups: string[] = [];
    for (const mode of MODE_ORDER) {
        const cards = pairs
            .filter((pair) => pairMode(pair.name) === mode)
            .map(
                (pair) =>
                    `<a class="card" href="${pageLink(pair.name)}"><h3>${escapeHtml(pair.name)}</h3><span class="pair">${sideHtml(pair, "before", undefined)}${sideHtml(pair, "after", undefined)}</span></a>`,
            );
        if (cards.length > 0) {
            const heading = hasModes ? headings[mode] : "";
            groups.push(`${heading}<div class="cards">\n${cards.join("\n")}\n</div>`);
        }
    }
    return groups.join("\n");
}

// Every page, keyed by file name.
export function buildPages(
    ticket: string,
    pairs: Pair[],
    summary: Summary,
    templates: PageTemplates,
): Map<string, string> {
    const pages = new Map<string, string>();
    const addPage = (name: string, html: string) => {
        if (pages.has(name)) {
            throw new Error(
                `Two pages would both be named ${name}.html. Rename one of the screenshots.`,
            );
        }
        pages.set(name, html);
    };

    addPage(
        "index",
        fillTemplate(templates.thumbnails, {
            ticket: escapeHtml(ticket),
            purpose: escapeHtml(summary.purpose),
            rejections: rejectionsHtml(summary.rejections),
            look_for: lookForHtml(summary.lookFor, pairs),
            thumbnails: thumbnailsHtml(pairs),
        }),
    );

    pairs.forEach((pair, index) => {
        addPage(
            pair.name,
            fillTemplate(templates.comparison, {
                ticket: escapeHtml(ticket),
                pair: escapeHtml(pair.name),
                previous_button: navButton("Previous", pairs[index - 1]?.name),
                next_button: navButton("Next", pairs[index + 1]?.name),
                before: sideHtml(pair, "before", pageLink(`before-${pair.name}`)),
                after: sideHtml(pair, "after", pageLink(`after-${pair.name}`)),
            }),
        );
    });

    // Previous and Next go through the before and then the after of each pair.
    const sides: Side[] = ["before", "after"];
    const screenshots = pairs.flatMap((pair) =>
        sides
            .filter((side) => pair[side])
            .map((side) => ({ pair, side, name: `${side}-${pair.name}` })),
    );
    screenshots.forEach(({ pair, side, name }, index) => {
        addPage(
            name,
            fillTemplate(templates.screenshot, {
                ticket: escapeHtml(ticket),
                screenshot: escapeHtml(name),
                pair: escapeHtml(pair.name),
                pair_link: pageLink(pair.name),
                previous_button: navButton("Previous", screenshots[index - 1]?.name),
                next_button: navButton("Next", screenshots[index + 1]?.name),
                image: sideHtml(pair, side, imagePath(name)),
            }),
        );
    });
    return pages;
}

// Write the comparison page of one evidence pass and return its pairs. Every
// page is built before the old ones are removed, so a mistake in the input
// leaves them in place.
async function makeComparisonPage(passDir: string): Promise<Pair[]> {
    const ticket = basename(resolve(passDir, "..", ".."));
    const fileNames = await readdir(join(passDir, "screenshots"));
    const pairs = buildPairs(fileNames);
    if (pairs.length === 0) {
        throw new Error(`${join(passDir, "screenshots")} has no screenshots.`);
    }
    const summary = parseSummary(
        await readFile(join(passDir, "comparison-summary.json"), "utf8"),
    );
    const readTemplate = (name: string) =>
        readFile(join(TEMPLATES_DIR, name), "utf8");
    const pages = buildPages(ticket, pairs, summary, {
        thumbnails: await readTemplate("thumbnails.html"),
        comparison: await readTemplate("comparison.html"),
        screenshot: await readTemplate("screenshot.html"),
    });
    const styleSheet = await readTemplate(STYLE_SHEET);

    const outputDir = join(passDir, "comparison");
    await rm(outputDir, { recursive: true, force: true });
    await mkdir(outputDir);
    await writeFile(join(outputDir, STYLE_SHEET), styleSheet);
    for (const [name, html] of pages) {
        await writeFile(join(outputDir, `${name}.html`), html);
    }
    return pairs;
}

// Thin CLI wrapper. Not exercised by the unit tests.
async function main(argv: string[]): Promise<void> {
    const [passDir] = argv;
    if (!passDir || argv.length > 1) {
        console.error("usage: make-comparison-page.ts <evidence pass directory>");
        process.exit(1);
    }
    const pairs = await makeComparisonPage(passDir);
    console.log(`${join(passDir, "comparison", "index.html")}`);
    console.log(`Pairs: ${pairs.length}`);
    for (const pair of pairs) {
        if (!pair.before) {
            console.log(`No before screenshot: after-${pair.name}.png`);
        }
        if (!pair.after) {
            console.log(`No after screenshot: before-${pair.name}.png`);
        }
    }
}

// Only run the CLI when invoked directly, not when imported by tests.
if (process.argv[1] === __filename) {
    main(process.argv.slice(2)).catch((err) => {
        console.error(err instanceof Error ? err.message : err);
        process.exit(1);
    });
}
