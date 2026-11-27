# Drawn Light 8: MIRROR

| Part | Video | Length |
|---|---|---|
| 8 | [08-mirror.mp4](https://github.com/bottobot/ResumeDash/releases/download/led-console-v1.0/drawn_light-08-mirror.mp4) · [captions](../../videos/drawn_light/08-mirror.srt) · [script](../../videos/drawn_light/08-mirror.md) | 1:23 |

MIRROR copies what you draw round the centre of the canvas, like a kaleidoscope, so one gesture fills the whole strip with a pattern. It works in Loop, Path and Ripples.

## Steps
(To follow these steps, start with a single empty segment covering the whole strip, in LOOP, with the MIX effect off.)
1. Draw a short stroke: one stroke lights one stretch of the strip.
2. Tap MIRROR: the pill turns ON, and there are twelve copies, six turns of the stroke, each also flipped. The copies light far more of the strip. SYMMETRY sets how many times the stroke is repeated round the centre.
3. Tap 2: two turns, each flipped, four copies. Often none crosses the strip.
4. Tap 3: three turns, six copies.
5. Tap 4: four turns, eight copies. The hint line says `Mirror ×4`.
6. Tap RIPPLES.
7. Tap near the strip: the ripple source is copied too, and the copies show as small dots. The copies turn slowly round the centre, all the time.
8. Tap MIRROR to turn it off: back to the one source you placed.

Recap: MIRROR copies and turns the drawing; SYMMETRY sets how many copies. Use MIRROR to fill the whole strip with a pattern from one gesture.

## Reference

| Control | Values | Default |
|---|---|---|
| MIRROR (rail) | ON / OFF, per segment | OFF |
| MIRROR · SYMMETRY (DRAW tab, while MIRROR is on) | 2, 3, 4, 6 turns, each turn also mirrored, so 2 × N copies (`dl_math.py` `mirror_points`). SYMMETRY is how many times the stroke is repeated round the centre | 6 |

## Good to know
- The pattern turns at 0.3 rad/s times the segment's SPEED (`engine.py` `MIRROR_RATE`, `_mirror`). At SPEED 1 one full turn takes 2π / 0.3, about 21 s.
- Turning MIRROR on or off blanks the segment's light for a moment; strokes, roads and sources are kept (`set_toggle` → `_reset_trails`).
- In Frames MIRROR is refused with `Mirror works with Loop, Path and Ripples.` and drawn dimmed (`set_toggle`).
- With SYMMETRY 2 the copies of a short stroke can miss the strip entirely.
