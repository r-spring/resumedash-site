# Drawn Light 9: SCAN

| Part | Video | Length |
|---|---|---|
| 9 | [09-scan.mp4](https://github.com/bottobot/ResumeDash/releases/download/led-console-v1.0/drawn_light-09-scan.mp4) · [captions](../../videos/drawn_light/09-scan.srt) · [script](../../videos/drawn_light/09-scan.md) | 1:31 |

SCAN holds your drawing as a picture and shows it on the strip only where a beam passes, like a scanner or a lighthouse. It works in Loop, Path and Ripples.

## Steps
(To follow these steps, start with a single empty segment covering the whole strip, in LOOP, with the MIX effect off.)
1. Draw along the whole strip. Without SCAN, the stroke runs along the strip and fades.
2. Tap SCAN. The light now lingers much longer, held as a faint picture. A beam (a cyan line) sweeps left to right across the canvas. LEDs light only as the beam passes them, then fade behind it.
3. Tap SHORT: FADE SHORT, and the light dies right behind the beam.
4. Tap LONG: a wide glow trails behind the beam.
5. Tap MED. BEAM, under SPEED, sets the beam's shape.
6. Tap RADAR: an arm turns round the centre, like a lighthouse.
7. Tap PULSE: a ring grows from the centre outward, again and again.
8. Tap SCAN to turn it off: the stroke replays along the strip again.

Recap: SCAN shows the drawing where the beam passes; BEAM picks its shape. Use SCAN for scanners and lighthouses.

## Reference

| Control | Values | Default |
|---|---|---|
| SCAN (rail) | ON / OFF, per segment | OFF |
| `SCAN · BEAM` (DRAW tab, while SCAN is on) | Sweep, Radar, Pulse. The row appears under SPEED while MIRROR is off, and under SYMMETRY while MIRROR is on (`ui.py` `_layout_draw`) | Sweep |

The beam figures are in reference (40 x 20) cells. At other grids, multiply by K (`engine.py` `Engine.k`).

| Beam | Movement | Trail behind it | Source |
|---|---|---|---|
| Sweep | A vertical line, left to right, 11 cells a second, then starts again | 5 cells × FADE | `dl_math.beam_position`, `scan_apply` |
| Radar | An arm round the centre, 1.8 rad/s | 1.1 rad × FADE | `dl_math.beam_position`, `scan_apply` |
| Pulse | A ring from the centre outward, 9 cells a second, every 30 cells | 3.5 cells × FADE | `dl_math.beam_position` |

## Good to know
- While SCAN is on, the drawing fades about ten times slower in Loop (time constant 10 s × FADE instead of 1.1 s) and about thirty times slower in Path (`engine.py` `SCAN_HOLD`).
- The beam's speed follows the segment's SPEED.
- Turning SCAN on or off blanks the segment's light for a moment (`_reset_trails`).
- In Frames SCAN is refused with `Scan works with Loop, Path and Ripples.` (`set_toggle`).
- FADE changes the beam's trail: under the SWEEP beam, SHORT lets the light die right behind the beam, LONG leaves a wide glow behind it, and MED sits between them.
