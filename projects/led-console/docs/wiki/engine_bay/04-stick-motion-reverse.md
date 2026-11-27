# Engine Bay 4: The stick, MOTION and REVERSE

Video: [04-stick-motion-reverse.mp4](https://github.com/bottobot/ResumeDash/releases/download/led-console-v1.0/engine_bay-04-stick-motion-reverse.mp4) (1:43) · [captions](../../videos/engine_bay/04-stick-motion-reverse.srt) · [script](../../videos/engine_bay/04-stick-motion-reverse.md)

The light on the strip is a soft bright patch that runs along it. The stick sets how fast it runs (push up or down) and where the pattern sits (push right or left). MOTION, the second switch, freezes it. The round REVERSE button turns its direction round.

## Steps
1. The bright patch runs toward the far end of the strip, about once every 3.7 seconds. The amber label means the console is dimming the strip to protect the power supply.
2. Push the stick up and hold: it gets faster the longer you hold. Top speed: 4.
3. Pull it down and hold: slowest, 0.10, shown on the readout. The patch creeps; it never stops.
4. Flick the stick up: one small step faster, and the patch visibly moves faster. Let go and the stick springs back to the middle; the speed stays.
5. Push the stick up and hold, to restore the speed. Hold for big changes, flick for small ones.
6. Tap the MOTION switch: the strip freezes where it was, and the glints too.
7. Push the stick right and hold: the patch slides along the strip. Sideways is position. It stops at +1.00, the limit, shown on the readout.
8. Flick the stick left: one small step back. Use position to line the patch up with a spot on the shelf.
9. Slide the MOTION switch up: running again.
10. Tap the round REVERSE button: the light runs the other way.
11. Tap Direction on the rail: forward again.

Recap: stick up and down for speed, sideways for position. Hold MOTION for a still picture; use REVERSE to match how the strip is mounted.

## Reference
| Control | Where | What it does | Range | Default |
|---|---|---|---|---|
| Stick, up / down (held) | Centre right of the photo | Speed changes at up to 1.76 a second, in proportion to how far the stick is pushed (full at 60 photo pixels). No touch in PATCH view (`theme.py` `_live`) | 0.10 to 4.00 | 2.25 |
| Stick, right / left (held) | as above | Position changes at up to 0.6 a second; position x 0.35 of the strip is how far the pattern is shifted | -1.00 to +1.00 | -0.35 |
| Stick flick | as above | One step: 0.31 speed (0.08 of the 3.9 range) or 0.12 position. The stick's tilt during the flick adds a little more, depending on the finger | | |
| MOTION | Second switch; "Motion" on the rail | Running or Held: the patch, the colour drift and the glints freeze | | Running |
| REVERSE | Round black button, bottom middle of the photo; "Direction" on the rail | Forward (toward the last LED) or Reverse | | Forward |

## Good to know
- The left column shows "4.00 speed / -0.35 position" while the stick was the last control touched (`theme.py` `_value`).
- Speed sets the pace: the patch moves 0.12 x speed strip lengths a second, so 3.7 s a lap at 2.25 and 2.1 s at 4 (`effect.py` `compute`).
- Position runs from -1 to +1 (`_set_steer` clamps).
- The stick keeps one axis per hold: the first movement picks up/down or left/right, and the other axis must be 1.4 times larger to take over (`theme.py` `stick_hold`).
- A flick is a release within 0.18 s that moved 12 px or more, or a release at more than 0.6 px per millisecond (`_release`). During the flick the stick is also briefly "held", which adds a little more than the step itself.
- With MOTION held, position, colours, knobs and dials still change the frozen picture; only the running stops. MOTION held also freezes the glints and HUE DRIFT (`effect.py` `compute`: `dt` is 0). The first frame after MOTION is turned back on does not move (`effect.py` `compute`, `_moving`).
- A REVERSE press that is cancelled springs back without toggling the direction (`theme.py` `_release`).
