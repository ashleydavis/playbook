# Videos

How a ticket's videos are recorded, named and shown. A video shows the developer what a screenshot cannot: an animation or an interactive element in action.

Everything here is in the ticket's latest evidence pass: `state/tickets/<queue>/<id>/evidence/implementation-N/`, where `N` is the highest number.

## When to record one

- Record a video when the ticket adds or changes an animation or an interactive element, which is anything whose behaviour a still image cannot show. Examples are a transition, a spinner, a drag, a resize, a menu that opens and a list that filters as the user types.
- A change that only alters how something looks when still, such as a label, a colour or a layout, needs no video. Neither does a change with no UI.
- Record the fewest videos that show the feature in action. That is usually one. One video can show several behaviours one after another. Videos are not recorded for every view or for both light and dark mode, as screenshots are.
- The Dev stage records the video when it captures the after screenshots. It is of the running app on the pass's own code, so each pass records it again and never copies it from an earlier pass. There is no before video.

Every pass has either a video or a reason for having none. The Rules check stage checks this.

## Names

- Videos are directly in the pass's `videos/` directory.
- A video is an MP4 file (H.264, `yuv420p`), which browsers and phones play.
- Its name says what it shows, in lower case with hyphens: `drag-column-divider.mp4`.

## When there is no video

Write the reason in `no-video.txt` in the pass's directory. The review shows it to the developer as written, so make it one or two full sentences in plain words about this ticket: `This ticket only changes the text of a label. The label does not move or respond to the mouse or keyboard.`

Delete `no-video.txt` when a later stage records a video for the same pass.

A pass with neither a video nor `no-video.txt` was captured before Playbook recorded videos.

## Recording

- **Never record the developer's own display.** It can show anything they have open. Record a virtual display that holds only the app, or use a recorder that captures only the app's own window or page.
- Use only test data, as for screenshots.
- Get the app to the right view first. Start recording just before the action and stop just after it. Aim for 5 to 15 seconds, because the file is committed to the state repo and stays in its history.
- Do the action at the speed a person would, with a pause of about half a second before and after each step, so the developer can follow it.
- Drive the app with what the project's end to end tests use, or with a tool that sends mouse and keyboard input to the virtual display.
- The recording script is throwaway, like a screenshot script. It never goes in `project/`.
- Stop every process the recording started: the app, the recorder and the virtual display.

### Linux

This needs `Xvfb` (a virtual X display) and `ffmpeg`. Run it as one script, so that the script can stop everything it started. Make the display the size of the app's window, with an even width and height because the video format needs them.

```bash
#!/usr/bin/env bash
set -euo pipefail

pass_dir="<absolute path of the evidence pass>"
work_dir="$(mktemp -d)"
app_pid=""
ffmpeg_pid=""
mkdir -p "$pass_dir/videos"

# Xvfb picks a free display number and writes it to the file.
Xvfb -displayfd 3 -screen 0 1280x800x24 -nolisten tcp 3> "$work_dir/display" &
xvfb_pid=$!
trap 'kill $ffmpeg_pid $app_pid $xvfb_pid 2> /dev/null || true; rm -r "$work_dir"' EXIT
for attempt in $(seq 50); do
    if [ -s "$work_dir/display" ]; then
        break
    fi
    sleep 0.1
done
display=":$(cat "$work_dir/display")"

# Without WAYLAND_DISPLAY the app cannot open on the developer's own display.
env -u WAYLAND_DISPLAY DISPLAY="$display" <start the app from the ticket's worktree> &
app_pid=$!
# ...wait until the app shows the right view...

# -t is the longest the video can be, in case the script never stops it.
ffmpeg -y -f x11grab -framerate 30 -video_size 1280x800 -i "$display" -t 30 \
    -c:v libx264 -crf 23 -pix_fmt yuv420p -movflags +faststart \
    "$pass_dir/videos/<name>.mp4" < /dev/null &
ffmpeg_pid=$!
sleep 1
# ...do the action in the app...

# SIGINT makes ffmpeg finish the file. It then exits with 255, which is not a
# failure, so check the file itself.
kill -INT "$ffmpeg_pid"
wait "$ffmpeg_pid" || echo "ffmpeg exited with $?."
ffmpeg_pid=""
```

An app that starts other processes may leave them running when it is killed. Check that none is left.

### Other ways to record

- **A web app, on any platform:** the project's browser test tool may record the page itself, such as Playwright's `recordVideo`, with no display needed. Convert its file to MP4: `ffmpeg -i <recording> -c:v libx264 -crf 23 -pix_fmt yuv420p -movflags +faststart <name>.mp4`.
- **Windows:** `ffmpeg` can record one window by its title, with `-f gdigrab -i title="<window title>"` in place of the `x11grab` input.
- **macOS:** it has no virtual display like `Xvfb`. There, `ffmpeg` records the whole screen. Use a recorder in the app's test tool that captures only the app's window or page.

When the machine has no way to record the app without recording the developer's display, never install a tool. Write `no-video.txt` with what the video would have shown and the tool that is missing. Record the same in the ticket's History.

## Checking the video

Look at every video before relying on it. Make one image of its frames, two for each second. Then read that image:

```bash
ffmpeg -y -i <name>.mp4 -vf "fps=2,scale=480:-1,tile=4x8" -frames:v 1 <temporary directory>/frames.png
```

The frames must show the app, the action from just before it starts to just after it ends. When they show anything else, record it again. Delete the image afterwards.

## In the review

The ticket's card counts the videos, or gives the reason there is none. The inspect menu in [pb:review](../.claude/commands/pb/review.md) always has "Show the video". The card strikes it out when there is none. A review never records a video.
