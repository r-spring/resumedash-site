# Drawn Light 4: Path mode

| Part | Video | Length |
|---|---|---|
| 4 | [04-path.mp4](https://github.com/bottobot/ResumeDash/releases/download/led-console-v1.0/drawn_light-04-path.mp4) · [captions](../../videos/drawn_light/04-path.srt) · [script](../../videos/drawn_light/04-path.md) | 1:39 |

PATH: draw a road, and a comet of light runs along it at a steady speed. Use it for light that travels: a chase, a runway, an orbit.

## Steps
(To follow these steps, start with a single empty segment covering the whole strip, in PATH, with the MIX effect off.)
1. Draw a road along the strip. The road shows dashed. Its ends are apart, so it is open. On an open road the comet runs to the end and back.
2. Tap ICE.
3. Draw a road back to its start. The ends meet: a closed road. The comet goes round and round. Each road keeps the colour it was drawn in.
4. Tap L: BRUSH sets the comet size for every road in the segment.
5. Tap S: both comets shrink.
6. Tap M.
7. Draw a tiny stroke. It is too short for a road, so nothing is added. A segment keeps four roads.
8. Draw three more roads. The fifth replaces the oldest: the amber road and its comet are gone.
9. Tap CLEAR SEGMENT 1. The first tap only asks: the button reads `Tap to confirm`, and the message names `Path roads`.
10. Tap it again within 3 s. Every road is gone: the strip is dark.

Recap: open roads bounce, closed roads circle; BRUSH sizes the comets.

## Reference

| Thing | Value | Source |
|---|---|---|
| Roads per segment | 4; a fifth removes the oldest | `engine.py` `MAX_PATHS`, `_add_path` |
| Shortest road | 3 reference cells (about 108 px of canvas) | `PATH_MIN_LEN`, `resample_track` |
| Closed road | Ends within 2.5 cells and longer than 8 cells | `PATH_CLOSE_GAP`, `PATH_CLOSE_LEN` |
| Comet speed | 13 reference cells a second (about 470 px/s at SPEED 1) | `PATH_V` |
| Comet size | BRUSH × 0.9 reference cells: S 0.9, M 1.44, L 2.34 (about 32, 52 and 84 px of canvas), the same on screen at every GRID | `PATH_R`, `_update_paths`; `dl_math.py` `BRUSH` (1.0, 1.6, 2.6) |
| Tail | 0.32 s time constant × FADE | `TAU_PATH` |
| Longest road | 1500 samples (600 cells); a longer road is cut and never closed | `MAX_PATH_PTS` |

A reference cell is one square of the 40 x 20 grid (36 px), whatever GRID is set to. K, the current grid's width divided by 40, converts it to the current grid (`engine.py` `Engine.k`, `REF_W = 40.0`).

## Good to know
- BRUSH works on every road of the segment at once (`PATH_R`, `_update_paths`), but COLOUR is fixed per road.
- A new road's comet starts at the road's first point at the moment you lift.
- How fast you drew a road does not matter: every comet moves at the same speed (`PATH_V`).
- On an open road each way takes the road's length divided by 13 cells a second (`engine.py` `PATH_V`).
- A road too short to keep adds nothing and shows no message (`PATH_MIN_LEN`).
- Up to three fingers can each draw a road at once (`MAX_POINTERS`).
- Roads are kept when the segment changes mode. CLEAR SEGMENT in Path removes only the roads (`Engine.clear`). It acts only on a second tap within 3 s (`ui.py` `_fire`, `_confirmed`, `CONFIRM_S`).
