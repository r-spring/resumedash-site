# Drawn Light 11: STRIP SHAPE

| Part | Video | Length |
|---|---|---|
| 11 | [11-strip-shape.mp4](https://github.com/bottobot/ResumeDash/releases/download/led-console-v1.0/drawn_light-11-strip-shape.mp4) · [captions](../../videos/drawn_light/11-strip-shape.srt) · [script](../../videos/drawn_light/11-strip-shape.md) | 1:14 |

STRIP SHAPE lays the strip over the canvas the way it really hangs, so what you draw lands on the LEDs you expect. The drawing never moves; only where the LEDs sit on it changes.

## Steps
(The canvas holds a still picture: rose, amber and ice bands, with dark rows between them. The MIX effect is off, so the dark rows stay dark. Lighting the whole strip draws more than the 5.6 A supply gives, so the strip label shows `POWER LIMIT: dimmed to` and a percentage.)
1. Tap STRIP.
2. Tap LINE: a straight line through the middle, and every LED sits on amber.
3. Tap WAVE: the strip swings through all three bands, two and a half times.
4. Tap CIRCLE: amber at both sides, ice at the bottom, rose at the top.
5. Tap SPIRAL: a spiral from the centre out, with amber first, then wider and wider swings. The start of the strip stays in the amber middle.
6. Tap LOOP 8: the shape the strip starts in, a figure eight across all three bands.

Recap: STRIP SHAPE sets where each LED sits on the canvas, for the whole strip. Pick the shape nearest to your strip, so light lands where you draw.

## Reference

| Shape | Where the strip runs (LED 0 to the last) |
|---|---|
| Loop 8 (default) | A figure eight from the centre, round the right loop, through the centre, round the left loop |
| Wave | Left to right, swinging up and down 2.5 times |
| Spiral | 3.2 turns out from the centre |
| Line | Straight across the middle, left to right |
| Circle | An oval round the centre, starting at the right, going down first. On the 2:1 canvas the radii .21 of the width and .42 of the height are equal in pixels, so it is a true circle on screen (`shapes.py` `'circle'`) |

## Good to know
- The shape is for the whole strip, all segments (`engine.py` `Engine.set_shape`, `shapes.py` `shape_uv`).
- Changing shape keeps every drawing; strokes, roads and sources are stored in canvas positions, not LED numbers.
- The MIX tab's GRID line (`LEDs/cell`) changes with the shape. It is the average over the cells the strip passes through (`ui.py` `_grid_info_line`).
- The shape also decides where the effect underneath falls, since Wave and Plasma are laid across the canvas (see the MIX page).
