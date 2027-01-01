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

It is a set of static HTML files that work when opened from disk, with no server and no files from the internet. Write a throwaway script to generate them from the file names in `screenshots/`, and delete the script afterwards. Each level opens the next:

1. **Thumbnails, `comparison/index.html`.** One row or card for each pair, with the before thumbnail on the left and the after thumbnail on the right. Clicking anywhere on a pair opens its full page comparison.
2. **Full page comparison, `comparison/<name>.html`.** One file for each pair, named after the pair without its first word. The before screenshot is on the left and the after screenshot is on the right. Clicking either one opens that screenshot full page.
3. **Single screenshot, `comparison/<screenshot>.html`.** One file for each screenshot, with the screenshot's whole name, such as `before-repo-details-wide-dark.html`. Clicking it opens the PNG file itself in `../screenshots/`.

The top of the thumbnails page tells the developer what they are reviewing. It has three short sections above the thumbnails, in this order, taken from the ticket's `index.md` and `detail.md`:

- **What this ticket is for:** one or two sentences on what was wrong or missing and what the ticket changes for someone using the app.
- **Rejections:** one line for each time the developer rejected the ticket, oldest first, with the date, what they rejected and how it was fixed. Read the whole `## History` section to find them: they are the "Human review: REJECTED" entries. Write `None` when there are none.
- **What to look for:** three to six bullets, each naming one thing to check in the screenshots and which screenshots show it. Take them from the acceptance criteria and the issues of the last rejection, and leave out criteria a screenshot cannot show, such as test coverage.

Keep the three sections concise enough that the first thumbnails show without scrolling. Use plain words that describe what is on the screen, with no names from the code. Say what to check and never whether it passes, because the developer does the judging.

Rules for the pages:

- Every clickable thing is an ordinary link (`<a href="...">`) around the image, with no JavaScript click handling, so the developer can right click any of them and open it in a new tab.
- A full page comparison and a single screenshot's page fit the window exactly, at any window size, with no scrolling. The button bar is one slim row that also holds the page's name, and the images take all the space below it, with no margins around them. Each image is scaled up or down to the largest size that fits whole, without being cropped or stretched.
- Every image has a visible `Before` or `After` label above it, on every kind of page, and its file name. The two labels have different colours.
- The title of a single screenshot's page starts with the screenshot's name, so the browser tab shows `before-` or `after-`. Every other page's title starts with the ticket ID. A full page comparison's title and heading also name the pair.
- A full page comparison and a single screenshot's page both have a bar at the top with an up arrow icon button at its left edge, and `Previous` and `Next` in its centre. The up button goes up one level. Each button has the same size and place on every page, so the developer can go through the pages by clicking in one spot. The name of the page a button leads to is in its tooltip. On the first page `Previous` is greyed out in its place, and on the last page so is `Next`. The buttons are ordinary links.
  - **Full page comparison:** up goes to the thumbnails. `Previous` and `Next` go to the pair before and after.
  - **Single screenshot:** up goes to the full page comparison of its pair. `Previous` and `Next` go through every screenshot, the before and then the after of each pair, so going from a before to its after is one click.
- A pair with one screenshot missing shows the text `No before screenshot` or `No after screenshot` in the empty place. It is never left out.
- Pairs are in name order, grouped under a heading for each mode when the app has a light/dark mode setting, dark first.
- The pages are in dark mode.
- All links and image paths are relative, because the ticket's directory moves between queues.

Before finishing, check that every PNG in `screenshots/` is on the thumbnails page exactly once, that every link and image path leads to a file that exists, and look at a rendered thumbnails page and a rendered full page comparison. Delete anything made for that check. Report the path of `comparison/index.html`, the number of pairs and the name of each screenshot that has no partner.
