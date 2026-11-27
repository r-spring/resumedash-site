# Gestural 2: Drawing a loop on a ribbon

Video: [02-draw-a-loop.mp4](https://github.com/bottobot/ResumeDash/releases/download/led-console-v1.0/gestural-02-draw-a-loop.mp4) (1:08) · [captions](../../videos/gestural/02-draw-a-loop.srt) · [script](../../videos/gestural/02-draw-a-loop.md)

On `1 LOOPER` every empty ribbon is a blank loop waiting for your finger. All four rows start `EMPTY`, and the strip is dark. Drag left to right and the light moves along the strip; drag higher and the light is wider. Lifting your finger closes the stroke into a loop that repeats. A tap on an empty ribbon only selects its row.

## Steps
1. Tap Track 1 once. A tap only selects the row: Track 1 stays `EMPTY`.
2. Drag left to right, high on Track 1. Lift, and Track 1 reads `PLAYING`: a wide violet light, one lap every 4 seconds (2 bars at 120 BPM). After the lift the ribbon is a graph: time across, strip position up. The light runs right with your stroke, then returns to where it began, and repeats. Each row is its own loop.
3. Drag right to left, low on Track 2. A thin cyan light runs the other way. Track 1 plays on.

Recap: drag to record, lift to loop; high draws wide, low draws thin.

## Reference
| Gesture on a ribbon | Axis or threshold | What it does | Range |
|---|---|---|---|
| Still tap | Finger moves less than 12 px (`ARM_PX`, `ui/looper_deck.py`) | Selects the row. Nothing is recorded. | 12 px |
| Drag left to right | X: 0 at the left end of the ribbon, 1 at the right | Sets where the light sits along the strip | 0 to 1 |
| Drag up and down | Y: 0 at the bottom, 1 at the top | Sets the width of the light: `0.04 + 0.14 × height × pressure`, with pressure at least 0.5, clamped (`ribbon_width`) | 0.04 to 0.18 for a normal touch (about 4 % to 18 % of the strip); 0.02 to 0.25 at most |
| Lift after a stroke | Finger up | Closes the take into the loop. The row reads `PLAYING`. | — |

## Good to know
- A loop lasts as many bars as its row's BARS setting (page 6). One bar is 2 seconds at 120 BPM, so a 2-bar row laps every 4 seconds, as in the video (`engine/track.py` `loop_duration_s`).
- A track's colour comes from the loaded show: `LoopTrack.default_color`, set by `apply_scene_to_tracks` in `engine/scene_store.py`. In Cosmic Nebula Track 1 is violet, Track 2 cyan, Track 3 magenta and Track 4 gold.
- The loop closes on itself. Time wraps at the end of the loop, so the light returns to the start of the stroke on every lap (`engine/spline.py` `CatmullRomSpline.evaluate`).
- The take starts at the moment the finger landed. A tap that does not move the finger never starts one (`ui/looper_deck.py` `_on_touch_down`, `_on_touch_move`).
- Once a row is `PLAYING`, touching its ribbon does not change the loop. Use `REC` or `DUB` to change it (page 3).
