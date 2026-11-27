# Drawn Light 3: Loop mode

| Part | Video | Length |
|---|---|---|
| 3 | [03-loop.mp4](https://github.com/bottobot/ResumeDash/releases/download/led-console-v1.0/drawn_light-03-loop.mp4) · [captions](../../videos/drawn_light/03-loop.srt) · [script](../../videos/drawn_light/03-loop.md) | 1:23 |

LOOP records a stroke, with its timing, and plays it back for ever. Use it for gestures: a sweep, a flicker, a heartbeat. Light shows on the strip only where a stroke passes over the dotted line of LEDs.

## Steps
(To follow these steps, start with a single empty segment covering the whole strip, in LOOP, with the MIX effect off.)
1. Draw slowly along the strip. It replays at the speed you drew it, then rests half a second.
2. Draw a quick one. It replays quickly. Both play at once.
3. Tap ROSE.
4. Draw a short stroke. Each stroke keeps the colour it was drawn in.
5. Draw away from the strip. The stroke shows on the canvas, but no LED is under it, so the strip stays as it was.
6. That made four strokes, the most a segment keeps. Draw a fifth: the oldest, the slow amber one, is gone.
7. Tap the canvas once. The brush flashes, and the message says `Too short to loop. Draw a longer stroke.` A tap is too short to record, so it does not replay.
8. Tap CLEAR SEGMENT 1. The first tap only asks: the button reads `Tap to confirm`, and the message says `Tap again to erase segment 1's Loop strokes. Its other modes keep theirs.`
9. Tap it again within 3 s. Every stroke is gone: the strip is dark.

Recap: a stroke replays with your timing; a segment keeps four. Use LOOP for gestures: a sweep, a flicker, a heartbeat.

## Reference

| Thing | Value | Source |
|---|---|---|
| Strokes kept per segment | 4; a fifth removes the oldest | `engine.py` `MAX_LOOPS`, `_add_loop` |
| Shortest stroke kept | 3 points and 0.15 s of segment time (real time × SPEED): at SPEED 0.25 a stroke needs 0.6 s of drawing | `LOOP_MIN_PTS`, `LOOP_MIN_DUR`; `engine.py` `touch_move`, `_add_loop` |
| Longest stroke | 1500 points (about 25 s of movement) | `MAX_LOOP_PTS` |
| Gap between replays | 0.5 s, in which no new light is stamped; the trail keeps fading through it | `LOOP_GAP`; `engine.py` `_update_loops` |
| How long light lingers | 1.1 s time constant × FADE (0.45, 1, 2.2) | `TAU_LOOP`, `dl_math.FADE` |
| Colour and width | Fixed per stroke when it is drawn (COLOUR, BRUSH) | `Loop.col`, `Loop.r` |

## Good to know
- Stroke timing is recorded with the real clock, also while Pause all is on, and scaled by the segment's SPEED at the time (`engine.py` `touch_move`), so a stroke replays as drawn; changing SPEED afterwards speeds or slows its replay.
- Up to three fingers can each draw a stroke at the same time; a fourth is ignored (`MAX_POINTERS`).
- A tap stamps the brush at once (`touch_down`) and is then dropped as too short (`LOOP_MIN_PTS`, `LOOP_MIN_DUR`), with the message `Too short to loop. Draw a longer stroke.` (`engine.py` `LOOP_TOO_SHORT`, `touch_up`; `ui.py` `_release`).
- CLEAR SEGMENT acts only on a second tap within 3 s (`ui.py` `_fire`, `_confirmed`, `CONFIRM_S`). Any other press, or 3 s passing, calls the request off. There is no undo.
- Strokes are kept when the segment changes mode, and come back when you return to LOOP. CLEAR SEGMENT in Loop removes only the Loop strokes (`Engine.clear`).
