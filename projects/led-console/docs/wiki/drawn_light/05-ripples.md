# Drawn Light 5: Ripples mode

| Part | Video | Length |
|---|---|---|
| 5 | [05-ripples.mp4](https://github.com/bottobot/ResumeDash/releases/download/led-console-v1.0/drawn_light-05-ripples.mp4) · [captions](../../videos/drawn_light/05-ripples.srt) · [script](../../videos/drawn_light/05-ripples.md) | 1:42 |

RIPPLES: tap to drop a source, and rings of light spread from it across the canvas. Where rings cross the strip, pulses run outward along it from the LEDs nearest the source. Use it for calm, breathing light around a point.

## Steps
(To follow these steps, start with a single empty segment covering the whole strip, in RIPPLES, with the MIX effect off.)
1. Tap near the strip. A source (a ringed dot) appears. Where rings cross the strip, pulses run outward along it, in both directions from the nearest LEDs.
2. Tap LONG: the rings now reach the whole strip.
3. Tap SHORT: only the LEDs near the source pulse.
4. Tap MED.
5. Tap ICE.
6. Tap a second spot: a second source, in ice. Each source keeps its colour.
7. Drag the ice source to the middle, where the two loops cross: its rings now reach both loops.
8. Tap the amber source: tapped again, a source is removed.
9. Drag across an empty spot: nothing happens. Only a tap adds a source.
10. Tap L: BRUSH changes nothing in RIPPLES. One source is left. A segment keeps six.
11. Tap six more spots. The seventh replaces the oldest: the source in the middle is gone.
12. Tap CLEAR SEGMENT 1. The first tap only asks: the button reads `Tap to confirm`, and the message names `ripple sources`.
13. Tap it again within 3 s. Every source is gone: the strip is dark.

Recap: tap to add a source, tap it to remove it, drag it to move it. Use RIPPLES for calm, breathing light around a point.

## Reference

| Gesture | Result | Source |
|---|---|---|
| Tap on an empty spot | Adds a source in the current COLOUR | `engine.py` `touch_up` |
| Tap within 1.6 cells (about 58 px) of a source | Removes that source | `PICK_R` |
| Drag starting on a source (moving over 0.6 cells) | Moves it | `DRAG_MIN`, `touch_move` |
| Drag starting elsewhere | Nothing, if the finger moves more than 0.6 reference cells. A press that moves less is a tap and adds a source | `engine.py` `DRAG_MIN`, `touch_up` |

| Thing | Value | Source |
|---|---|---|
| Sources per segment | 6; a seventh removes the oldest | `MAX_EMITTERS` |
| How far rings reach | Rings dim to 1/e over 9 cells × FADE (0.45, 1, 2.2). They are cut where their weight drops under 0.01, about 4.6 times further | `dl_math.ripples` docstring, `_ripple_setup`, `RIPPLE_CUT` |
| Ring speed | The phase rate is 5 rad/s × SPEED. Outward, the rings move at about 4.5 reference cells a second × SPEED | `engine.py` `RING_RATE`; `dl_math.ripples` (phase `d * 1.1 / K - 5 T`) |
| BRUSH | No effect in Ripples | |

## Good to know
- A source keeps the colour selected when it was placed.
- A new segment made with + Add or + Split starts in Ripples with one source, at the average canvas position of the segment's LEDs. On a curved segment that point can be off the strip (`engine.py` `add_segment`). See the segments page.
- With MIRROR on, each source is copied round the centre too. See the MIRROR page.
- Sources are kept when the segment changes mode. CLEAR SEGMENT in Ripples removes only the sources (`Engine.clear`). It acts only on a second tap within 3 s (`ui.py` `_fire`, `_confirmed`, `CONFIRM_S`).
