# Making the how-to videos

**Rule one: show what each control affects, not just how to press it.** See [Show what it affects](#show-what-it-affects-not-just-how-to-press-it).

**Rule two: no video is longer than 3 minutes.** See [the three-minute rule](#the-three-minute-rule).

**Rule three: every caption stays up long enough to read.** See [Captions must be readable](#captions-must-be-readable-in-the-time-they-are-shown).

**The aim behind all three: a viewer becomes competent quickly.** The picture directs with visual cues, the words explain, and nothing is said twice. See [The aim](#the-aim-competent-quickly).

## How a video is recorded

Nothing is screen-recorded from the Pi (only Little Guy can reach it, and the kiosk has no recorder). The console's real program runs on a PC, in-process, and a script drives it:

- `tools/demo_videos/recorder.py`: the `Recorder`. Runs the console on a virtual clock (exactly 30 frames a second, the same on every run), moves a finger marker, sends real press / move / release events through the program's own `App.handle_event`, and composes each 1920x1080 video frame: the kiosk's 1920x720 screen on top, the **LED STRIP** band under it (what a real strip would show that frame: its label, a lane for direction arrows, the LEDs, and room for brackets), and the caption panel at the bottom. Frames go straight to ffmpeg (H.264).
- `tools/demo_videos/studio_driver.py`: the `StudioDriver`. Builds Studio's `App` on a private, empty state folder with LED settings already saved (300 LEDs unless `SETUP` says otherwise), and finds controls by name.
- `tools/demo_videos/make_video.py`: renders `tools/demo_videos/<console>/vNN_slug.py` to `docs/videos/<console>/NN-slug.mp4`, plus `NN-slug.srt` (captions with times) and `NN-slug.md` (the script as text).

What is real: every pixel of the console's screen, every LED value, every reaction to a touch. What is not: timing (a PC is faster than the Pi 4, and the clock is virtual), and multi-finger touch (one finger only).

## Render command

Always under a memory cap. **Only one `make_video.py` renders at a time on the whole machine**: it takes a lock, and the others wait their turn in the order they arrived (each prints that it is waiting). The timeout below includes that wait, so it is long:

```bash
cd tools/demo_videos      # from the repository root
systemd-run --user --scope -q -p MemoryMax=2G -p MemorySwapMax=0 timeout 3600 \
  ../../.venv/bin/python make_video.py studio v03_power_brightness
```

Renders are headless: `make_video.py` and `studio_driver.py` force SDL's dummy video driver before pygame starts, so no window opens on the desktop, and the render runs at low priority (`nice 10`, two encoder threads). Any script of your own that imports pygame must set `SDL_VIDEODRIVER=dummy` **before** importing it, and must run under `timeout` and the same memory cap.

### Knowing when a render has hung

`make_video.py` watches itself. Every 30 seconds a watchdog thread writes `tools/demo_videos/.render.status` (the video, frames so far, when the last frame was made). It stops a render in three cases: no new frame for 120 seconds (hung); slower than a third of real time for two minutes running, that is, on course to take more than three times the video's length (crawling); or the script has passed the 3-minute limit (see the three-minute rule). There is no fixed wall-clock limit: a healthy render takes less than twice the video's length (0.5x alone, about 1.5x on a busy machine). In each case the watchdog prints every thread's stack (so the stuck line is visible), kills the encoder and exits with **code 3**. A render waiting for the lock gives up after 50 minutes. Nothing is left running in any of these cases.

To see what is going on at any moment:

```bash
.venv/bin/python tools/demo_videos/make_video.py --status
```

It prints the render in progress as of the watchdog's last look, up to 30 seconds ago (video seconds made, wall time, seconds since the last frame, and `<-- NOT MOVING` if it has stalled), every render waiting its turn, and the last result (`finished`, `failed`, `HUNG ...`, `TOO SLOW ...`, `TOO LONG ...`). Limits can be changed per run with `DEMO_STALL_S`, `DEMO_MIN_RATE`, `DEMO_MAX_VIDEO_S` and `DEMO_MAX_WAIT_S`.

Look at the result before calling it done. Pull frames and read them:

```bash
ffmpeg -loglevel error -y -ss 42 -i docs/videos/studio/03-power-brightness.mp4 -frames:v 1 /path/in/your/scratch/f42.png
```

Check at least: the frame after every tap or drag (did the screen do what the caption says?), one frame per caption (does it fit, is the amber box on the right control?), and the last frame.

## A script file

```python
TITLE = 'Studio 3: Power and brightness'      # 'Studio N: ...', N is the file's number
SUBTITLE = 'Turning the strip on and off, and setting how bright it is'
SETUP = {}       # optional StudioDriver arguments: configured=False (no LED settings yet), led_count=300

def script(r, d):          # r: Recorder, d: StudioDriver
    r.title_card()
    r.note('One or two sentences on what this video covers.')
    r.step('Tap the green ON button, top right. It turns the strip off.', hold=1.5)
    r.tap(d.hit('power'))
    r.unspot()
    r.note('The button now reads OFF and the strip is dark.')
```

### Recorder (`r`)

| Call | What it does |
|---|---|
| `r.title_card()` | The title over the dimmed screen for 2.8 s. Always first. |
| `r.step(text, hold=None)` | A numbered caption ("STEP 3") for something the viewer does. Held for its reading time, or `hold` seconds (use a short hold, 1.5 to 2.5 s, when the action follows at once: the caption stays up during the action). |
| `r.note(text, hold=None)` | A caption with no number: an explanation, or what to notice. |
| `r.tap(rect_or_point, after=0.6)` | Glides the finger there, presses, lets go. The control is boxed in amber and the rest of the screen dims a little: the `Rect` given, or for a point the control found under it. |
| `r.drag(start, end, seconds=1.2, path=None, spot=None)` | Press at `start`, slide to `end` (or through `path`, a list of points), let go. Use slow drags (1.5 to 3 s) so the eye can follow. |
| `r.move_to(point, seconds)`, `r.press()`, `r.release()`, `r.wait(s)` | The pieces, for a hold or an unusual gesture. While pressed, `move_to` sends motion events. |
| `r.type_text('Porch')` | Types on the touch keyboard (handles capitals and digits). Then tap `d.hit('key', 'done')`. |
| `r.spot = rect` / `r.unspot()` | Put the amber box on something without touching it / remove it. |
| `r.spot_band()` | Put the amber box round the LED STRIP band and its label (the current drawn and POWER LIMIT), when that is what the viewer should look at. |
| `r.hide_finger()` | Take the finger marker off the screen. |

A caption holds at most four lines (three for a numbered step); longer raises an error. With the Words rules below it should never come close.

### Driver (`d`)

`d.hit(action, arg=None)` returns the `Rect` of a control, as laid out right now (so ask for it after the page or drawer it lives on is open). The names are the desk's own hit actions (`ui.hits` in `multi_console/programs/studio/ui.py`, `timeline.py`, `library.py`):

| Where | Names |
|---|---|
| Header, all pages | `power`, `setup`, `bri`, `consoles`, `corner`, `('tab', 'show' / 'segments' / 'shows')` |
| SHOW page | `play`, `len-`, `len+`, `ruler`, `('track', lane_id)` (lane id 0 is the ALL lane), `('lane_head', lane_id)`, `('block', block_id)`, `('block_handle', block_id)` |
| Block editor (a block selected) | `('ed_tab', 'effect' / 'color')`, `('effect', i)` 0..9, `speed`, `intensity`, `('palette', i)` 0..11, `('slot', i)` 0..2, `wheel`, `sv`, `('rgb', i)` 0..2, `kelvin`, `('recent', i)`, `ed_fade`, `ed_dup`, `ed_del`, `ed_done` |
| SEGMENTS page | `('seg', index)`, `('lane_on', index)`, `add`, `del`, `name`, `start`, `stop`, `offset`, `group`, `space`, `segbri`, `rev`, `mirror`, `all` |
| SHOWS page | `('show_card', show_id)`, `show_load`, `show_new`, `show_dup`, `show_rename`, `show_del` |
| SETUP panel | `('setup_key', ('count', +10))`, `('setup_key', ('psu', -500))`, `('setup_key', ('order', 'RGB'))`, `('setup_key', 'save')`, `('setup_key', 'cancel')` |
| Name keyboard | `('key', 'a')`, `('key', 'shift')`, `('key', 'backspace')`, `('key', 'done')`, `('key', 'cancel')` |

Helpers: `d.track_point(lane_id, t)` (the point on a lane at t seconds), `d.slider_point(action, frac)` (a point `frac` 0..1 along a slider), `d.wheel_point(hue)` (a point on the colour ring), `d.block(block_id)` (the block's dict), `d.show` (the loaded show's dict), `d.ui`, `d.app`, `d.app.host`.

A script may set state up directly when the set-up is not the subject (for example `d.app.ui.load_show('three-zones')` before the title card, to start from a livelier show). Everything the video **teaches** must be done with the finger.

The four factory shows are `warm-lamp` (loaded at first start: one solid block on the ALL lane), `three-zones`, `ocean-drift` and `ember-to-twinkle`.

## The aim: competent quickly

Each video exists so that someone who has never used the console can use that feature a few minutes later. Two things get them there fastest, and they are the owner's direction for every script:

- **The picture directs, the words explain.** Where a control is, what to look at, which LEDs changed and which way the light moves are shown with visual cues, never described in words. The words are saved for what a control is for, what it changed and when to use it.
- **Efficient.** No sentence that the picture already says, no warm-up, no repetition. Basic things go by quickly; a complex instruction gets the time it needs.

### Visual cues

Use the cue that fits, and vary them: a video that only ever draws a box teaches the eye to ignore the box.

| Cue | Call | Use it for |
|---|---|---|
| Box | automatic on `r.tap` / `r.drag`; `r.spot = rect` | The control being touched or named. **Every new box blinks twice quickly**, then stays. |
| Arrow | `r.arrow(rect_or_point, 'two words', side='auto')` | "Look here" at something that is not being touched: where a result appears, the next control. A label of one to three words at most. |
| Underline | `r.underline(rect)` | A value or readout that just changed (the clock, a slider's number, a card's name). |
| Ring | `r.ring(rect_or_point)` | Something small: the playhead, a slider knob, a block's handle. |
| Spotlight | `r.spotlight(rect, ...)` | Darkens everything else. For when the viewer must look at one area and nothing else: the row that changed, the editor, the cards. |
| Strip bracket | `r.band_mark(led_from, led_to, 'Left lane')` | Which LEDs a caption is about, on the LED STRIP band. Use it whenever only part of the strip changes. |
| Strip arrow | `r.band_arrow(led_from, led_to, 'runs this way')` | The direction light is moving on the strip. Drawn in its own lane between the label and the LEDs. `label_at='tip'` puts the words past the point, for two arrows leaving the same place. |
| Strip box | `r.spot_band()` | The strip's label: current drawn and POWER LIMIT. |
| Emphasis | `'... the *playhead* is ...'` in the caption | The one word in a caption that matters: bold, amber, underlined. Control names in capitals turn amber by themselves. |

- Arrows, underlines, rings, spotlights and strip marks belong to the caption they are given under and disappear with it (`keep=True` holds one until `r.clear_marks()`). Give them **after** the `r.note` / `r.step` they illustrate (use `hold=0` on the caption, add the cues, then `r.wait(recorder.reading_time(text))`, or put the cues first with `keep=True`). The helper below does it in one call.
- **Every caption that says something changed points at where it changed.** A result on the strip gets a strip bracket or a strip arrow; a result on the screen gets an arrow, an underline or a spotlight.
- At most two cues besides the box at one time.
- **A cue on something that moves must follow it.** Give `r.ring`, `r.arrow` or `r.underline` a function instead of a fixed place (`r.ring(lambda: playhead_point(d))`): it is asked again every frame. A fixed ring on the playhead of a playing show is left behind within a second.
- **An arrow must not stand on a neighbour of what it points at.** Between two rows of similar things (lanes, cards, keys) an arrow reads as pointing at the wrong one: use the box there. Check every arrow in a rendered frame.
- `r.underline(r.band_label_rect)` underlines the strip's label (the current drawn and POWER LIMIT), whatever its width.
- `d.playhead()`, `r.wait_playhead(seconds)`: wait for a moment in the show instead of hand-tuning holds. `d.seek(s)` and `d.set_brightness(n)` are for set-up before the title card.

```python
import recorder

def show(r, text, *cues, watch=0.0):
    """A note with its cues: `cues` are callables that add marks; `watch` adds seconds to look."""
    r.note(text, hold=0)
    for cue in cues:
        cue()
    r.wait(recorder.reading_time(text) + watch)

show(r, 'Only the *Left* lane dims.', lambda: r.band_mark(0, 100, 'Left'), lambda: r.underline(d.hit('segbri')))
```

### Words

- **Cut every location phrase.** "at the bottom right of the editor", "top row, right of the brightness bar", "the third tab down the left side": the box or an arrow shows it. A step is the action alone: "Tap LOAD."
- **One idea per caption, in the fewest words.** Lead with the result: "Strip goes dark: 5 %." not "With a half-amp supply the whole strip goes almost dark: it is dimmed to 5 %."
- **No filler:** "This video shows", "Right now", "Now", "Look at", "as you can see", "as the numbers say", "let us". The title card already said what the video is.
- **Open with what the feature is for** in one sentence of about twelve words, then act. Close with one recap line and "Next: ...".
- **Numbers only where they matter** to using the control.
- A step is at most about eight words; a note about fourteen. Longer means two ideas: split it, or let a cue carry one of them.

### Pace

Reading time is worked out per caption (`recorder.reading_time`): about 3.4 plain words a second, plus extra for each number, control name, clause and long word. So a plain sentence goes by quickly and a dense instruction is given longer, without the author doing anything.

- **Do not put `hold=` on notes.** The default is right. Use extra time only for looking, not reading: `watch=` in the helper above, or `r.wait_playhead()`.
- Steps keep a short `hold=` (about 1 second): the action that follows keeps the caption on screen.
- A hold shortened by hand may go no lower than 85 % of the default. Below that the renderer refuses the script, and `--length` lists the caption.
- If a basic explanation feels slow, it has too many words. If a complex one feels rushed, split it into two captions.

## Show what it affects, not just how to press it

The owner's requirement, and the most important rule here: **operating a control is not explaining it.** Tapping a button and reading out the number that changed teaches nothing. For every control a video covers, the script has four beats:

1. **What it is for.** One sentence, in terms of what the viewer wants ("SUPPLY stops the strip drawing more current than your power supply can give").
2. **Operate it** with the finger.
3. **Show the consequence where it lands**, and say what to look at. The consequence is never the control's own readout. It is on the LED STRIP band, on the timeline, on another page, in a later moment of the show. Set the scene up so the difference is unmistakable (a before and an after), go and look at it (change page if that is where it shows), and hold long enough to see it.
4. **When you would use it.** One practical sentence ("use MIRROR for a strip that runs both ways from the middle of a shelf").

Checks before a script is done:

- For each control: can a viewer who only watches (no sound, no prior knowledge) say what changed in the light or the show because of it? If the honest answer is "a number changed", the script is not done.
- Does the scene make the effect visible? A SPEED slider on a Solid block at speed 0, or a FADE with no neighbouring block, shows nothing. Pick the effect, colours and show that expose it.
- Follow consequences across pages: a lane renamed on SEGMENTS shows its new name on the SHOW timeline; a show made with NEW appears as a card; a block's colour shows on the strip only while the playhead is inside the block.
- Show the limits and the refusals as consequences too: what the strip or the screen does at each end of a range, and the message when Studio says no.
- A control that truly changes nothing in some situation: say so and show that nothing changes.

### The LED STRIP band is a real strip

The band under the screen is what a physical strip would show, not just the numbers the program computed: the frame goes through the console's own power governor, is sent in the colour order SETUP names, and is read by a pretend strip with a fixed real length and wiring. The label above it gives the current drawn against the supply and turns amber with `POWER LIMIT: dimmed to N %` when the governor is holding the strip back. So these can be shown, and must be where the video covers them:

- **SUPPLY:** with a bright show, a small supply dims the whole strip and the label says so.
- **COLOR ORDER:** the wrong order shows the wrong colours (red comes out green).
- **LED COUNT:** a count below the strip's real length leaves the far end dark; a count above it pushes the end of the show off the strip.

`SETUP = {'strip_leds': 300, 'strip_order': 'GRB'}` sets the pretend strip (defaults: as many LEDs as `led_count`, wired GRB). `d.strip_label()` is the label's text.

## Captions must be readable in the time they are shown

A caption that goes by before it can be read explains nothing. The renderer works out how long each caption needs (see Pace, above) and refuses a script in which any caption is on screen for less than 85 % of that. `make_video.py --length` lists each such caption with the time it needs.

- A caption is on screen from its `r.step` / `r.note` until the next one, so the taps and drags that follow a step count towards its time.
- **Never speed captions up to fit the three-minute limit or to keep up with the show.** Say less, let a cue carry it, or split the part. To land a caption on a moment in the show, seek to just before it with a tap on the ruler, or use `r.wait_playhead()`.

## The three-minute rule

**No video is longer than 3 minutes (180 seconds).** This is the owner's rule and the renderer enforces it: a render that passes 180 s is stopped, and `make_video.py` exits with an error. A feature that needs longer is split into smaller sub-feature videos, each of which stands on its own.

- **Naming:** parts of topic 6 are `v06a_solid_and_gradient.py`, `v06b_rainbow_and_wave.py`, ... with `TITLE = 'Studio 6a: Solid and Gradient'`. They render to `06a-solid-and-gradient.mp4` and sort in order. A topic that fits in one video keeps its plain number (`v03_power_brightness.py`).
- **Each part is complete:** the title card, one sentence on what this part covers, the steps, a one-line recap, and "Next: video 6b, ...". Re-explain in a few words anything the part depends on (for example how to open the block editor); do not assume the viewer watched the part before.
- **Split by sub-feature, not by the clock:** one control or one small group of related controls per part (two or three effects; one slider; ADD and DEL; the keyboard). Aim for 1:30 to 2:45.
- **Measure before rendering:** `make_video.py --length studio v06a_solid_and_gradient v06b_rainbow_and_wave` runs the scripts with nothing drawn or encoded and prints each length. It also lists every caption that is too fast to read. It is many times faster than a render, takes no lock and writes no files. Render only when the length is under 180 s and the content is final.
- **When a script is split, delete the old long one** and its outputs (`docs/videos/studio/NN-slug.mp4`, `.srt`, `.md`).
- **The wiki keeps one page per topic** (`docs/wiki/studio/06-effects-speed-intensity.md`), with a "Videos" table at the top listing every part and its length, and the steps grouped under a heading per part.

## Writing rules

1. **Read the source first.** Every sentence about what a control does, its range, or its limits must be true of the code in `multi_console/programs/studio/`.  A control inventory, if you have one, is a good map but is older than the code: check it against the files. If something behaves differently from what you expected, the video shows what really happens.
2. **Write for someone who has never seen Studio.** Plain words, short sentences. Name a control exactly as the screen labels it, in capitals: "tap DUP". Say where it is the first time: "DUP, at the bottom of the editor".
3. **One action per step.** The step says what to do; the next note says what happened and what to look at ("the strip turns blue").
4. **Explain a word the first time it is used** (lane, block, playhead, slot). The viewer may not have watched the other videos.
5. **Show the result on the strip.** Choose effects, colours and a show that make the change obvious in the LED STRIP band. Wait long enough to see it.
6. **Cover everything the feature has**: every button, both ends of every slider, what happens at a limit, the second tap of a confirm, the toast when something is refused.
7. **Do not edit `recorder.py`, `studio_driver.py` or `make_video.py`.** Other agents are using them. Put any helper you need in your own script file, and report what you wished the harness had.
8. Open with the title card and a note on what the video covers; end with a one-line recap and "Next: video N, ...".

## The wiki page for each video

For every video, write `docs/wiki/studio/NN-slug.md`:

```markdown
# Studio N: Title

Video: NN-slug.mp4 (m:ss) · captions · script

One paragraph: what this feature is for.

## Steps
1. ...

## Reference
A table of every control in this feature: name on screen, where it is, what it does, range and default.

## Good to know
Limits, refusals, what is saved, anything surprising. Each with the source file and function it comes from.
```

The page must stand on its own for someone who cannot play the video.

## The power limit in videos

Decided 2026-11-15 (the owner approved the sample, which was presented with this recommendation): **videos run on the kiosk's default settings.** When the amber `POWER LIMIT` label shows, the first caption in which it matters explains it in one line ("Amber label: the console is dimming the strip to protect the power supply."). Stage the brightness or the supply before the title card **only** where the limit would make the video's own claim untrue or invisible (for example a video about one lane's brightness, where the governor would rescale every lane).

## A console other than Studio

`make_video.py <console> [names]` loads `tools/demo_videos/<console>_driver.py` and builds its `Driver(folder, **SETUP)`; scripts live in `tools/demo_videos/<console>/vNN_slug.py`, videos in `docs/videos/<console>/`, wiki pages in `docs/wiki/<console>/`. `studio_driver.py` is the model. A driver must:

- force `SDL_VIDEODRIVER=dummy` and `SDL_AUDIODRIVER=dummy` before importing pygame, and keep all state in the private `folder` it is given (never `~/.config`, never the Pi, no network, no real system commands);
- run the console's real program in-process on the recorder's `VirtualClock`, with no SPI hardware;
- provide `screen` (the 1920x720 surface), `led_count`, `led_frame()` (N x 3 uint8, what a real strip would show), `event(ev)`, `step(dt)` (one frame of the console's own loop: update, LEDs, draw unless `self.draw` is False), `exit_code`, `t`, `draw`, `close()`;
- provide `hit(name, arg=None)` returning the `Rect` of a control by the console's own names, and if it can: `rect_at(pos)` (automatic box), `layout_key()` (drop a stale box), `rect_held()` (box follows a dragged thing), `strip_label()` (words over the LED band).

Titles are `'<Console name> N: ...'`. Everything else in this guide applies unchanged.
