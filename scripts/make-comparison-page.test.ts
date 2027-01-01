// Unit tests for the comparison page builder. Filesystem-free: every case drives
// the pure helpers with small in-memory templates. The CLI, the real templates
// and the links between the written files are covered by
// smoke-make-comparison-page.sh.

import {
    buildPages,
    buildPairs,
    escapeHtml,
    fillTemplate,
    parsePngSize,
    parseSummary,
    type ImageSize,
    type PageTemplates,
    type Summary,
} from "./make-comparison-page";

const TEMPLATES: PageTemplates = {
    thumbnails: "{{ticket}}|{{purpose}}|{{rejections}}|{{look_for}}|{{thumbnails}}",
    comparison:
        "{{ticket}}|{{pair}}|{{previous_button}}|{{next_button}}|{{before}}|{{after}}|{{annotated}}|{{annotated_switch}}",
    screenshot:
        "{{ticket}}|{{screenshot}}|{{pair}}|{{pair_link}}|{{previous_button}}|{{next_button}}|{{image}}|{{annotated}}|{{annotated_switch}}",
};

const SUMMARY: Summary = {
    purpose: "Shows <long> paths.",
    rejections: [],
    lookFor: [{ what: "Paths", check: "Are shortened.", pairs: ["home-dark"] }],
    annotations: {},
};

const NO_SIZES = new Map<string, ImageSize>();

const HIGHLIGHT = { label: "New <box>", x: 100, y: 200, width: 50, height: 20 };

describe("escapeHtml()", () => {
    test("escapes the characters that end text or an attribute", () => {
        expect(escapeHtml(`<a & "b">`)).toBe("&lt;a &amp; &quot;b&quot;&gt;");
    });
});

describe("fillTemplate()", () => {
    test("fills every use of a name, and leaves $ in a value alone", () => {
        expect(fillTemplate("{{a}} {{b}} {{a}}", { a: "$&", b: "2" })).toBe("$& 2 $&");
    });

    test("throws when a name has no value", () => {
        expect(() => fillTemplate("{{a}}", {})).toThrow("{{a}}");
    });

    test("throws when a value has no place in the template", () => {
        expect(() => fillTemplate("text", { a: "1" })).toThrow("{{a}}");
    });
});

describe("parseSummary()", () => {
    test("returns a valid summary", () => {
        expect(parseSummary(JSON.stringify(SUMMARY))).toEqual(SUMMARY);
    });

    test("a summary with no annotations field has no annotations", () => {
        const { annotations, ...older } = SUMMARY;
        expect(parseSummary(JSON.stringify(older)).annotations).toEqual(annotations);
    });

    test.each([
        ["a list", []],
        ["a pair with no highlights", { "home-dark": [] }],
        ["an empty highlight", { "home-dark": [null] }],
        ["no label", { "home-dark": [{ ...HIGHLIGHT, label: "" }] }],
        ["a long label", { "home-dark": [{ ...HIGHLIGHT, label: "x".repeat(51) }] }],
        ["text for a number", { "home-dark": [{ ...HIGHLIGHT, x: "1" }] }],
        ["a box with no width", { "home-dark": [{ ...HIGHLIGHT, width: 0 }] }],
    ])("throws on annotations with %s", (_, annotations) => {
        expect(() => parseSummary(JSON.stringify({ ...SUMMARY, annotations }))).toThrow(
            "annotation",
        );
    });

    test.each([
        ["purpose", { ...SUMMARY, purpose: "" }],
        ["rejections", { ...SUMMARY, rejections: "None" }],
        ["lookFor", { ...SUMMARY, lookFor: [] }],
        ["lookFor item", { ...SUMMARY, lookFor: [{ what: "Paths" }] }],
    ])("throws when %s is wrong", (field, summary) => {
        expect(() => parseSummary(JSON.stringify(summary))).toThrow(field);
    });
});

describe("parsePngSize()", () => {
    test("reads the width and height from the header", () => {
        const bytes = Buffer.alloc(24);
        bytes.write("\x89PNG", 0, "latin1");
        bytes.writeUInt32BE(900, 16);
        bytes.writeUInt32BE(773, 20);
        expect(parsePngSize(bytes)).toEqual({ width: 900, height: 773 });
    });

    test("throws when the file is not a PNG", () => {
        expect(() => parsePngSize(Buffer.from("text"))).toThrow("not a PNG");
    });
});

describe("buildPairs()", () => {
    test("pairs by name, dark before light before no mode", () => {
        const pairs = buildPairs([
            "after-plain.png",
            "before-b-light.png",
            "after-b-dark.png",
            "before-b-dark.png",
            "after-a-dark.png",
        ]);
        expect(pairs).toEqual([
            { name: "a-dark", before: false, after: true },
            { name: "b-dark", before: true, after: true },
            { name: "b-light", before: true, after: false },
            { name: "plain", before: false, after: true },
        ]);
    });

    test("throws on a screenshot with another name", () => {
        expect(() => buildPairs(["home.png"])).toThrow("home.png");
    });
});

describe("buildPages()", () => {
    const pairs = buildPairs([
        "before-home-dark.png",
        "after-home-dark.png",
        "after-new-dark.png",
    ]);

    test("makes the thumbnails, one page per pair and one per screenshot", () => {
        const pages = buildPages("search-1", pairs, SUMMARY, TEMPLATES, NO_SIZES);
        expect([...pages.keys()]).toEqual([
            "index",
            "home-dark",
            "new-dark",
            "before-home-dark",
            "after-home-dark",
            "after-new-dark",
        ]);
    });

    test("the thumbnails page holds the escaped summary and a mode heading", () => {
        const index = buildPages("search-1", pairs, SUMMARY, TEMPLATES, NO_SIZES).get("index");
        expect(index).toContain("Shows &lt;long&gt; paths.");
        expect(index).toContain("<p>None</p>");
        expect(index).toContain('Are shortened. <a href="home-dark.html">home-dark</a>');
        expect(index).toContain("<h2>Dark mode</h2>");
    });

    test("lists rejections, and has no heading when no pair has a mode", () => {
        const index = buildPages(
            "search-1",
            buildPairs(["after-home.png"]),
            {
                ...SUMMARY,
                rejections: ["First.", "Second."],
                lookFor: [{ what: "Home", check: "Shows.", pairs: [] }],
            },
            TEMPLATES,
            NO_SIZES,
        ).get("index");
        expect(index).toContain("<li>First.</li>\n<li>Second.</li>");
        expect(index).toContain("<li><b>Home:</b> Shows.</li>");
        expect(index).not.toContain("<h2>");
    });

    test("a comparison links its sides and its neighbours, and shows a missing side", () => {
        const pages = buildPages("search-1", pairs, SUMMARY, TEMPLATES, NO_SIZES);
        expect(pages.get("home-dark")).toContain('<span class="button off">Previous</span>');
        expect(pages.get("home-dark")).toContain('href="new-dark.html" title="new-dark">Next');
        expect(pages.get("home-dark")).toContain('class="side" href="before-home-dark.html"');
        expect(pages.get("new-dark")).toContain("No before screenshot");
        expect(pages.get("new-dark")).toContain('<span class="button off">Next</span>');
    });

    test("a screenshot goes from its before to its after, and up to its pair", () => {
        const page = buildPages("search-1", pairs, SUMMARY, TEMPLATES, NO_SIZES).get("before-home-dark");
        expect(page).toContain("|home-dark.html|");
        expect(page).toContain('href="after-home-dark.html" title="after-home-dark">Next');
        expect(page).toContain('href="../screenshots/before-home-dark.png"');
    });

    test("throws when the summary names a pair with no screenshot", () => {
        const summary = {
            ...SUMMARY,
            lookFor: [{ what: "Paths", check: "Are shortened.", pairs: ["gone"] }],
        };
        expect(() => buildPages("search-1", pairs, summary, TEMPLATES, NO_SIZES)).toThrow("gone");
    });

    test("throws when two pages would have the same name", () => {
        const clash = buildPairs(["after-index.png"]);
        const summary = {
            ...SUMMARY,
            lookFor: [{ what: "Paths", check: "Are shortened.", pairs: [] }],
        };
        expect(() => buildPages("search-1", clash, summary, TEMPLATES, NO_SIZES)).toThrow("index.html");
    });

    describe("annotations", () => {
        const sizes = new Map([["home-dark", { width: 600, height: 400 }]]);
        const annotate = (highlight: typeof HIGHLIGHT) =>
            buildPages(
                "search-1",
                pairs,
                { ...SUMMARY, annotations: { "home-dark": [highlight] } },
                TEMPLATES,
                sizes,
            );

        test("draws the box and label on the comparison and the after page", () => {
            const pages = annotate(HIGHLIGHT);
            for (const name of ["home-dark", "after-home-dark"]) {
                expect(pages.get(name)).toContain('x="100" y="200" width="50" height="20"');
                expect(pages.get(name)).toContain("New &lt;box&gt;");
                expect(pages.get(name)).toContain('id="annotated-switch"');
            }
        });

        test("pages with nothing to annotate have no switch", () => {
            const pages = annotate(HIGHLIGHT);
            for (const name of ["before-home-dark", "new-dark", "after-new-dark"]) {
                expect(pages.get(name)).not.toContain("annotated-switch");
            }
        });

        test("the label is above the box, and below it at the top of the image", () => {
            expect(annotate(HIGHLIGHT).get("home-dark")).toContain(
                '<foreignObject x="100" y="183" width="500"',
            );
            expect(annotate({ ...HIGHLIGHT, y: 5 }).get("home-dark")).toContain(
                '<foreignObject x="100" y="27" width="500"',
            );
        });

        test("the label of a box on the right ends at the box's right edge", () => {
            expect(annotate({ ...HIGHLIGHT, x: 500 }).get("home-dark")).toContain(
                '<foreignObject x="0" y="183" width="550" height="15"><div class="note right"',
            );
        });

        test("throws when a box is outside the image", () => {
            expect(() => annotate({ ...HIGHLIGHT, x: 560 })).toThrow("outside the image");
        });

        test("throws when the size of an annotated image is missing", () => {
            const summary = { ...SUMMARY, annotations: { "home-dark": [HIGHLIGHT] } };
            expect(() => buildPages("search-1", pairs, summary, TEMPLATES, NO_SIZES)).toThrow("size");
        });

        test("throws when the pair has no after screenshot", () => {
            const summary = { ...SUMMARY, annotations: { gone: [HIGHLIGHT] } };
            expect(() => buildPages("search-1", pairs, summary, TEMPLATES, NO_SIZES)).toThrow("gone");
        });
    });
});
