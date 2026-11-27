# Drawn Light 1: A tour of the console

| Part | Video | Length |
|---|---|---|
| 1 | [01-tour.mp4](https://github.com/bottobot/ResumeDash/releases/download/led-console-v1.0/drawn_light-01-tour.mp4) · [captions](../../videos/drawn_light/01-tour.srt) · [script](../../videos/drawn_light/01-tour.md) | 1:35 |

Drawn Light turns finger drawing into light. The LED strip is laid along a shape over a drawing area (the canvas); every LED lights with whatever is drawn under it. The first start shows a demo drawing in three segments. This page names every part of the screen.

## Steps
1. The band under the screen is your strip, as it really looks. Its moving colours are an effect under every drawing, set in MIX.
2. The dotted line is the same strip, laid over the canvas. The strip is cut into three segments, each with its own drawing. Ticks on the dotted line mark where segments meet. The canvas shows the selected segment, 1.
3. Draw along segment 1. Your stroke replays on its own, at the speed you drew it. Each LED lights with whatever is drawn under it. The hint line says how to draw in this mode. The readout gives the grid size, the LEDs and the segments.
4. There are four ways to draw: LOOP, PATH, RIPPLES and MORE (FRAMES is under MORE). MIRROR and SCAN change how the drawing repeats and shows.
5. Tap STRIP: the segments, and the shape the strip is laid in.
6. Tap MIX: the effect underneath, the grid size, and the brightness.
7. Tap DRAW: the colour, brush, fade and speed for the selected segment.
8. PAUSE ALL freezes every segment. CLEAR SEGMENT, tapped twice, erases what this mode drew. SETUP holds the strip length, the power supply and the colour order. CONSOLES goes back to the list of consoles.

Recap: draw on the canvas; the rail and the three tabs shape how it plays.

## Reference

| On screen | Where | What it is for |
|---|---|---|
| DRAWN LIGHT and the numbered badge, SEGMENT | Rail, top | The selected segment's number. This square is also the corner code zone (four quick taps open the system menu) and holds no buttons |
| LOOP, PATH, RIPPLES, MORE (FRAMES, LESS) | Rail | The selected segment's way of drawing (videos 3 to 6) |
| MIRROR, SCAN | Rail, bottom | Kaleidoscope copies and a revealing beam (videos 8, 9) |
| Canvas | Middle, 1440 x 720 | Draw here. Shows the selected segment's drawing only, the strip as a dotted tube, a numbered badge per segment (amber: selected), ticks between segments, dashes over free LEDs |
| Readout | Canvas, top right | `40 × 20 GRID · 565 LEDS · 3 SEGMENTS`; while paused the whole readout turns amber, with `PAUSED · ` in front |
| Hint line | Canvas, bottom left | Segment, mode, Mirror / Scan, and one sentence on how to draw in this mode |
| CONSOLES | Panel, top left | Leaves Drawn Light for the console picker (fires on release inside the button) |
| SETUP | Panel, top right | LED COUNT, SUPPLY, COLOR ORDER (video 2) |
| DRAW, STRIP, MIX | Panel tabs | The selected segment's brush settings; segments and strip shape; the effect, grid and brightness for the whole strip |
| Pause all / Play all, Clear segment N | Panel, bottom | Freeze everything. Clear segment N empties the selected segment's current mode and acts on a second tap within 3 s (video 13; `ui.py` `_confirmed`, `CONFIRM_S`) |

## Good to know
- Each segment has its own drawing; the canvas shows only the selected one's. A segment's LEDs read only that segment's drawing (`engine.py` `Engine.frame`, `dl_math.Sampler`).
- Saving is automatic. The drawing is written once the glass has been quiet for 0.5 s, or once a change has waited 5 s with no finger down; never while a finger is down (`host.py` `maybe_persist`, `PERSIST_QUIET_S`, `PERSIST_DEADLINE_S`). Each write is power-cut safe (`host.py` `write_text_atomic`).
- Pressing Escape or closing the window ends the program. The corner code exits with code 43 (`main.py` `handle_event`). CONSOLES exits with code 42: `main.py` `App._switch_event` calls `request_exit(SWITCH_EXIT_CODE)`, and the constant is `SWITCH_EXIT_CODE = 42` in `multi/handover.py`; `multi/switch_button.py` only decides when the switch fires.
