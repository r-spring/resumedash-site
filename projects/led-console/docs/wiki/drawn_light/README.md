# Drawn Light

Drawn Light is the kiosk console where you draw with a finger and the LED strip shows the drawing. The strip is laid along a shape over a 2:1 drawing grid (the canvas); every LED lights with whatever is drawn under it. The strip is cut into up to eight **segments**, back to back, and each segment has its own drawing and its own way of drawing (a **mode**). An optional colour effect runs under the whole strip.

Source: `multi_console/programs/drawn_light/` (`ui.py` screen and touch, `engine.py` segments and modes, `dl_math.py` the maths, `shapes.py` strip shapes, `host.py` settings, saving and LED output, `setup_screen.py` LED SETUP, `main.py` the frame loop).

## Videos and wiki pages

| Part | Topic | Video | Wiki page |
|---|---|---|---|
| 1 | A tour of the console | [01-tour.mp4](https://github.com/bottobot/ResumeDash/releases/download/led-console-v1.0/drawn_light-01-tour.mp4) | [01-tour.md](01-tour.md) |
| 2a | First start and LED COUNT | [02a-first-start.mp4](https://github.com/bottobot/ResumeDash/releases/download/led-console-v1.0/drawn_light-02a-first-start.mp4) | [02-led-setup.md](02-led-setup.md) |
| 2b | SUPPLY | [02b-supply.mp4](https://github.com/bottobot/ResumeDash/releases/download/led-console-v1.0/drawn_light-02b-supply.mp4) | [02-led-setup.md](02-led-setup.md) |
| 2c | COLOR ORDER | [02c-color-order.mp4](https://github.com/bottobot/ResumeDash/releases/download/led-console-v1.0/drawn_light-02c-color-order.mp4) | [02-led-setup.md](02-led-setup.md) |
| 3 | Loop mode | [03-loop.mp4](https://github.com/bottobot/ResumeDash/releases/download/led-console-v1.0/drawn_light-03-loop.mp4) | [03-loop.md](03-loop.md) |
| 4 | Path mode | [04-path.mp4](https://github.com/bottobot/ResumeDash/releases/download/led-console-v1.0/drawn_light-04-path.mp4) | [04-path.md](04-path.md) |
| 5 | Ripples mode | [05-ripples.mp4](https://github.com/bottobot/ResumeDash/releases/download/led-console-v1.0/drawn_light-05-ripples.mp4) | [05-ripples.md](05-ripples.md) |
| 6a | Frames: painting | [06a-frames-paint.mp4](https://github.com/bottobot/ResumeDash/releases/download/led-console-v1.0/drawn_light-06a-frames-paint.mp4) | [06-frames.md](06-frames.md) |
| 6b | Frames: playing | [06b-frames-play.mp4](https://github.com/bottobot/ResumeDash/releases/download/led-console-v1.0/drawn_light-06b-frames-play.mp4) | [06-frames.md](06-frames.md) |
| 7a | COLOUR and BRUSH | [07a-colour-brush.mp4](https://github.com/bottobot/ResumeDash/releases/download/led-console-v1.0/drawn_light-07a-colour-brush.mp4) | [07-draw-tab.md](07-draw-tab.md) |
| 7b | FADE and SPEED | [07b-fade-speed.mp4](https://github.com/bottobot/ResumeDash/releases/download/led-console-v1.0/drawn_light-07b-fade-speed.mp4) | [07-draw-tab.md](07-draw-tab.md) |
| 8 | MIRROR and SYMMETRY | [08-mirror.mp4](https://github.com/bottobot/ResumeDash/releases/download/led-console-v1.0/drawn_light-08-mirror.mp4) | [08-mirror.md](08-mirror.md) |
| 9 | SCAN and BEAM | [09-scan.mp4](https://github.com/bottobot/ResumeDash/releases/download/led-console-v1.0/drawn_light-09-scan.mp4) | [09-scan.md](09-scan.md) |
| 10a | Segments: select, add, remove | [10a-segments.mp4](https://github.com/bottobot/ResumeDash/releases/download/led-console-v1.0/drawn_light-10a-segments.mp4) | [10-segments.md](10-segments.md) |
| 10b | Segments: START, STOP, free LEDs | [10b-start-stop.mp4](https://github.com/bottobot/ResumeDash/releases/download/led-console-v1.0/drawn_light-10b-start-stop.mp4) | [10-segments.md](10-segments.md) |
| 11 | STRIP SHAPE | [11-strip-shape.mp4](https://github.com/bottobot/ResumeDash/releases/download/led-console-v1.0/drawn_light-11-strip-shape.mp4) | [11-strip-shape.md](11-strip-shape.md) |
| 12a | EFFECT, LEVEL and BLEND | [12a-effect-blend.mp4](https://github.com/bottobot/ResumeDash/releases/download/led-console-v1.0/drawn_light-12a-effect-blend.mp4) | [12-mix-tab.md](12-mix-tab.md) |
| 12b | GRID and BRIGHTNESS | [12b-grid-brightness.mp4](https://github.com/bottobot/ResumeDash/releases/download/led-console-v1.0/drawn_light-12b-grid-brightness.mp4) | [12-mix-tab.md](12-mix-tab.md) |
| 13 | Pause all, Clear segment, saving | [13-pause-clear-save.mp4](https://github.com/bottobot/ResumeDash/releases/download/led-console-v1.0/drawn_light-13-pause-clear-save.mp4) | [13-pause-clear-save.md](13-pause-clear-save.md) |

Lengths are in each wiki page's Videos table.

## Fingers and timing

Drawn Light takes up to **three** drawing fingers at once on the canvas (`engine.py` `MAX_POINTERS = 3`; a fourth finger is ignored), each finger its own stroke, road or ripple, and a stepper can be held while another finger draws. The console runs at 30 frames a second idle and 60 while a finger is down (`main.py` `TARGET_FPS`, `TURBO_FPS`), and nothing here measures how it runs on the Pi 4.

The corner code (four quick taps in the top-left square, which opens the system menu) and the CONSOLES button (which leaves Drawn Light for the console picker) both end the program.

## Inventory: every screen, control, gesture, limit and refusal

### The screen (1920 x 720), `ui.py`

| Area | Where | What it holds |
|---|---|---|
| Rail | x 0 to 120 | DRAWN LIGHT title and the selected segment's number badge (the top 220 px square is the corner-code zone and holds no buttons); mode buttons LOOP, PATH, RIPPLES, then MORE (or FRAMES and LESS); the MIRROR and SCAN toggles, each with an ON / OFF pill |
| Canvas | x 120 to 1560 (1440 x 720) | The selected segment's drawing on the grid, the strip as a dotted tube with each LED as a dot in its real colour, a numbered badge per segment (amber for the selected one), boundary ticks between segments, dashes over free LEDs, the readout top right (`40 × 20 GRID · 565 LEDS · 3 SEGMENTS`; while paused the whole readout turns amber, with `PAUSED · ` in front), the hint line bottom left (segment, mode, Mirror / Scan, one sentence on how to draw), toasts top left |
| Panel | x 1560 to 1920 | CONSOLES and SETUP; the DRAW, STRIP and MIX tabs; a fixed bottom row: Pause all (Play all while paused) and Clear segment N (it acts on a second tap within 3 s; the label reads `Tap to confirm` after the first) |

### Modes (rail), one per segment, `engine.py`

| Mode | Gesture | What the strip does | Limits |
|---|---|---|---|
| LOOP | Draw a stroke | The stroke replays for ever with your timing, with a 0.5 s gap between replays in which no new light is stamped; the trail keeps fading through the gap, so it is not dark at once | 4 strokes per segment, the oldest goes (`MAX_LOOPS`); a stroke under 3 points or 0.15 s is dropped; 1500 points (`MAX_LOOP_PTS`) |
| PATH | Draw a road | A comet runs it: round and round when the ends meet (closed), back and forth when not | 4 roads per segment (`MAX_PATHS`); a road under 3 reference cells is dropped; closed means ends within 2.5 cells and longer than 8 cells; 1500 samples |
| RIPPLES | Tap: a ripple source. Drag a source: move it. Tap a source: remove it | Rings spread from each source | 6 sources per segment, the oldest goes (`MAX_EMITTERS`) |
| FRAMES (under MORE) | Tap or drag across cells | A six-frame flip book, 6 frames a second | 6 frames (`N_FRAMES`); a press on a cell already in the colour erases instead |

MORE shows FRAMES on the rail; LESS hides it again. While a segment is in Frames, MORE is not shown.

### DRAW tab (the selected segment)

| Control | Values | Default |
|---|---|---|
| COLOUR | Amber, Rose, Ice, Lime, Violet, White | Amber |
| BRUSH | S, M, L (radius 1, 1.6, 2.6 reference cells) | M |
| FADE (not in Frames) | Short, Med, Long (x 0.45, 1, 2.2) | Med |
| FRAMES (Frames only) | six thumbnails, `n / 6`; Play frames / Pause frames | frame 1, playing |
| SPEED | 0.25x to 2.00x in 0.05 steps | 1.00x |
| MIRROR · SYMMETRY (Mirror on) | 2, 3, 4, 6 | 6 |
| SCAN · BEAM (Scan on) | Sweep, Radar, Pulse | Sweep |

### STRIP tab

| Control | What it does |
|---|---|
| SEGMENTS `n / 8` bar | Live strip on top, segment blocks below; tap a block to select it; drag near a boundary (18 px) to move it |
| + Add N free / + Split | Free LEDs at the end become a new segment; with none free, the selected segment splits in half. The new segment starts in Ripples with one source. Drawn dimmed when it cannot, but it still takes the press, which then shows its refusal toast |
| − Remove | The selected segment's LEDs join the one before it (the next one when it is segment 1). Drawn dimmed with one segment, but it still takes the press, which then shows its refusal toast. Acts on a second tap within 3 s (the label reads `Confirm`); any other press or 3 s calls it off |
| START − + / STOP − + | Move the selected segment's first LED / end by one; hold to repeat (after 0.4 s, every 0.08 s; after 1 s five LEDs every 0.05 s). Segment 1's START is fixed at 0 |
| `LEDs a–b · n LEDs`, `N free LEDs stay dark` | Readouts |
| STRIP SHAPE | Loop 8, Wave, Spiral, Line, Circle |

### MIX tab (the whole strip)

| Control | Values | Default |
|---|---|---|
| EFFECT UNDERNEATH | Off, Wave, Plasma | Wave |
| LEVEL | 0 to 60 % (`max 60%`), disabled when Off | 30 % |
| BLEND | Over, Add, Screen, disabled when Off; note under it | Over |
| GRID | 32 x 16, 40 x 20, 48 x 24, 60 x 30; line under it: cell size in px and mm, and LEDs/cell (the average over the cells the strip passes through) | 40 x 20 |
| BRIGHTNESS | 5 to 100 % in 1 % steps (strip only) | 60 % |

### LED SETUP (`setup_screen.py`)

LED COUNT −100 −10 −1 +1 +10 +100 (1 to 2709), SUPPLY −1000 −500 −100 +100 +500 +1000 mA (500 to 8000), COLOR ORDER GRB RGB BGR BRG GBR RBG, CANCEL, SAVE. Opens by itself until the first SAVE; the strip is dark until then. A LED COUNT that would delete segments warns on the first SAVE (`SAVE again to delete segment N and its drawing.`) and needs a second SAVE.

### Refusals and messages (toasts)

| When | Message | Source |
|---|---|---|
| MIRROR or SCAN tapped in Frames | `Mirror works with Loop, Path and Ripples.` / `Scan works with ...` | `engine.py` `set_toggle` |
| + Add with 8 segments | `Eight segments is the limit. Remove one first.` | `add_segment` |
| + Split on a one-LED segment | `Segment N has one LED and can't be split.` | `add_segment` |
| + Add / + Split done | `Segment N added on the K free LEDs at the end.` / `Segment N split in half. The new half is segment N+1.` | `add_segment` |
| − Remove with one segment | `One segment always remains.` | `remove_segment` |
| − Remove done | `Segment N removed. Its LEDs joined segment N-1.` | `remove_segment` |
| SETUP save fails | `Save failed. Check the journal.` | `host.py` `apply_settings` |
| − Remove of segment 1 done | `Segment 1 removed. Its LEDs joined the next segment.` | `engine.py` `remove_segment` |
| First tap on − Remove | `Tap Confirm to remove segment N and its drawing. Its LEDs join segment N-1.` (segment 1: `... Its LEDs join the next segment.`) | `ui.py` `_fire` ('remove') |
| First tap on Clear segment N | `Tap again to erase segment N's Loop strokes. Its other modes keep theirs.` (in Path, Ripples and Frames the mode's name replaces `Loop strokes`: `Path roads`, `ripple sources`, `frame N`) | `ui.py` `_fire` ('clear'), `CLEARS` |
| A Loop stroke too short | `Too short to loop. Draw a longer stroke.` | `engine.py` `LOOP_TOO_SHORT` |
| A paint or thumbnail tap that stops the flip book | `Frames paused to paint. Tap Play frames to play them.` | `ui.py` `FRAMES_PAUSED` |
| SETUP status line, when a LED COUNT would delete segments | `SAVE again to delete segment N and its drawing.` | `host.py` `count_warning` |

Silent refusals: a Path road too short, a fourth finger, a stepper key at its limit (that key is truly disabled), a drag on Ripples that starts away from a source.

### Saving

Two files in the console's own folder, both written power-cut safe: `settings.json` (LED COUNT, SUPPLY, COLOR ORDER, BRIGHTNESS) and `drawing.json` (every segment and everything drawn, the mix, grid and shape). The drawing is written once the glass has been quiet for 0.5 s, or after 5 s between touches at most, never while a finger is down (`host.py` `maybe_persist`), and again on every exit. A first start, or a drawing that will not load, starts the demo drawing: three segments in Loop, Ripples and Path.
