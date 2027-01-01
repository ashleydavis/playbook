# Screenshots

How a ticket's UI screenshots are named, and how to make the comparison page that shows them to the developer. Which views need a screenshot is in Verification and Evidence in the [pb:next](../.claude/commands/pb/next.md) skill.

Everything here is in the ticket's latest evidence pass: `state/tickets/<queue>/<id>/evidence/implementation-N/`, where `N` is the highest number.

## Names

- Every screenshot's file name starts with `before-` or `after-`, so the developer can tell which one they are looking at from the name alone. Before is the app without the ticket's change. After is the app with it.
- The rest of the name says what the screenshot shows, and ends with the mode when the app has a light/dark mode setting: `before-repo-details-wide-dark.png`, `after-repo-details-wide-dark.png`.
- The before and the after of the same view have the same name except for that first word. The comparison page pairs them by it.
- Every screenshot is directly in the pass's `screenshots/` directory. There are no `before/` and `after/` subdirectories, because a file's directory is not shown by an image viewer or a browser tab.
- A view the ticket adds has only an `after-` screenshot. A view it removes has a `before-` screenshot and an `after-` screenshot of what is there instead.

When a pass already has screenshots with other names, rename them to these names before making the page. Work out which are before and which are after from their directory, their name and the pass's `acceptance-check.md`. Then correct the names in the pass's `acceptance-check.md` and its other markdown files. Leave logs and capture scripts as they are, because they record what was run. Never change, retake or delete an image.

## Comparison page

Every pass with screenshots has a comparison page at `comparison/index.html`, beside `screenshots/`. Make it after the last screenshot is taken, and make it again whenever a screenshot is added, retaken or renamed. Renaming screenshots and making the page are allowed while the ticket is in `human-review/`.

The page is made from templates, a data file and the screenshots. To make it:

1. Write the data file, `comparison-summary.json`, in the pass's directory (see [The data file](#the-data-file)).
2. Run the script from `state/`. It finds the screenshots itself, and replaces any page made before:

   ```bash
   bun ../scripts/make-comparison-page.ts tickets/<queue>/<id>/evidence/implementation-N
   ```

3. Look at a rendered thumbnails page and a rendered full page comparison. Delete anything made for that check.
4. Report what the script printed: the path of `comparison/index.html`, the number of pairs and each screenshot that has no partner.

Never edit a file in `comparison/`, because the next run replaces it. The text comes from the data file and the layout comes from the templates.

### The data file

`comparison-summary.json` holds the text at the top of the thumbnails page, which tells the developer what they are reviewing. Take it from the ticket's `index.md` and `detail.md`:

```json
{
    "purpose": "Long file paths lost the end of the file name. The ticket shortens them in the middle instead.",
    "rejections": [
        "2026-12-31: Rejected because the repo's path was not shortened. Fixed by shortening every path the same way."
    ],
    "lookFor": [
        {
            "what": "File lists",
            "check": "a long path keeps its start and its whole file name.",
            "pairs": ["changes-paths-narrow-dark"]
        }
    ],
    "annotations": {
        "changes-paths-narrow-dark": [
            { "label": "Start and file name both show", "x": 585, "y": 250, "width": 210, "height": 24 }
        ]
    }
}
```

| Field | What it holds |
|---|---|
| `purpose` | One or two sentences on what was wrong or missing and what the ticket changes for someone using the app. |
| `rejections` | One line for each time the developer rejected the ticket, oldest first, with the date, what they rejected and how it was fixed. Read the whole `## History` section to find them: they are the "Human review: REJECTED" entries. An empty list shows as `None`. |
| `lookFor` | Three to six things to check in the screenshots. Take them from the acceptance criteria and the issues of the last rejection, and leave out criteria a screenshot cannot show, such as test coverage. |
| `lookFor`: `what` | The thing to check, in a few words. |
| `lookFor`: `check` | What it should look like. |
| `lookFor`: `pairs` | The pairs that show it, each a screenshot's name without `before-` and `.png`. The page links to them. |
| `annotations` | For each pair, the highlights to draw on its after screenshot (see [Annotations](#annotations)). |

Keep the text concise enough that the first thumbnails show without scrolling. Use plain words that describe what is on the screen, with no names from the code. Say what to check and never whether it passes, because the developer does the judging.

### Annotations

An annotated after screenshot has boxes around what to look for, each with a short label. The comparison page and the after screenshot's own page have an `Annotated` switch that changes between the plain and the annotated version in place. The switch stays as the developer left it from page to page.

The page draws the boxes from `annotations` in the data file, over the screenshot. The PNG file is never changed.

- Annotate every after screenshot the pass takes where the ticket's change can be seen. Highlight what the change affects, usually one to three boxes, and take the labels from `lookFor`.
- `x`, `y`, `width` and `height` are in pixels of the PNG file, from its top left corner. Take them from the element's position in the running app when the capture tool can report it, multiplied by the display scale when the PNG is larger than the window. Otherwise read them from the image.
- A label is a few words, and at most 50 characters. It says what to look at and never whether it passes.
- Look at every annotated screenshot on the finished page. Each box must be around the right thing and no label may cover what it describes or another label.
- A pass whose screenshots were taken without annotations stays as it is. Do not add annotations to it when the page is made again. Its pages have no switch.

### The templates

The templates are in [templates/comparison-page/](../templates/comparison-page/). To change how the pages look, change them there. The script replaces each `{{name}}` with its value, and stops with an error when a name and the values do not match.

| Template | Page | What it shows |
|---|---|---|
| `thumbnails.html` | `comparison/index.html` | The text from the data file, then a card for each pair, dark mode first. Clicking a card opens its comparison. |
| `comparison.html` | `comparison/<pair>.html` | The before and the after side by side. Clicking either one opens its own page. |
| `screenshot.html` | `comparison/<screenshot>.html` | One screenshot. Clicking it opens the PNG file. |
| `viewer.css` | `comparison/viewer.css` | The style of the comparison and screenshot pages, and of the annotations. |
| `viewer.js` | `comparison/viewer.js` | Remembers the `Annotated` switch from page to page. |

A change to the templates or the script keeps to these rules:

- The pages are static files in dark mode that work when opened from disk, with no server and no files from the internet. Every link and image path is relative, because the ticket's directory moves between queues.
- Everything that opens a page or an image is an ordinary link with no JavaScript, so the developer can right click it and open it in a new tab.
- Every image has its file name and a `Before` or `After` label above it, in different colours. A missing side says so in its place and is never left out.
- A screenshot page's title starts with the screenshot's name, so the browser tab shows `before-` or `after-`. Every other title starts with the ticket ID.
- The comparison and screenshot pages fit the window exactly, with no scrolling. Each image is as large as it can be without being cropped or stretched.
- Those two pages have an up arrow button at the left of the bar, which goes up one level, and `Previous` and `Next` in its centre. Each button is in the same place on every page, so the developer can go through the pages by clicking in one spot. On a screenshot page, `Next` goes from a before to its after.
