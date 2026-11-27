# Helm Desk 4: Speed, Steer, Reverse and Motion

The centre flight stick sets how fast the light travels and where the pattern sits. The motion switch freezes it. The rubber cable gland, a round button at the lower centre of the desk, reverses its direction.

## Videos

| Part | Video | Length | Captions | Script |
|---|---|---|---|---|
| 4: Speed, Steer, Reverse and Motion | [04-speed-and-direction.mp4](https://github.com/bottobot/ResumeDash/releases/download/led-console-v1.0/helm_desk-04-speed-and-direction.mp4) | 1:23 | [srt](../../videos/helm_desk/04-speed-and-direction.srt) | [md](../../videos/helm_desk/04-speed-and-direction.md) |

## Steps
1. Hold the centre stick forward (up). Full forward: the bands race toward the far end.
2. Hold the stick back (down). Full back: the bands creep. Even the slowest still moves; to stop, use the motion switch. At full tilt, speed falls from full to 0.1 in about 2.2 s.
3. Flick the stick forward three times. Each flick: a notch faster.
4. Tap the motion switch (`tog_u1`). Motion off: the bands stop.
5. Hold the stick right. Right slides the stopped bands toward the far end.
6. Hold the stick left. Left slides them back.
7. Tap motion again. They travel again.
8. Tap the cable gland (`gland`). It stays down; the bands run back toward the start of the strip.
9. Tap the gland again. It pops up: forward again.

Recap: stick for speed and position, gland for direction, motion to stop.

## Reference
| Control | Where | Gesture | Range | Default |
|---|---|---|---|---|
| Centre stick N/S (`stick_c`) | Centre of desk | Hold up or down (speed moves 0.45 of its range a second); a flick steps 8 % | `speed` `0.1..4.0` | `2.245` |
| Centre stick E/W (`stick_c`) | Centre of desk | Hold right or left (0.6 a second); a flick steps 0.12 | `steer` `-1.0..1.0` | `-0.35` |
| Motion (`tog_u1`) | Upper row, 2nd switch | Tap, or a vertical flick | Running / Frozen | Running (`True`) |
| Cable gland (`gland`) | Lower centre (828, 607) | Tap: latches down for reverse, pops up for forward | Forward / Reverse | Forward (`False`) |

## Good to know
- Speed never falls below 0.1, the floor in `effect.py` `PARAMS`. Use the motion switch to stop the pattern.
- At full tilt the stick moves speed by 0.45 of its range a second, so from full speed to the floor takes about 2.2 s (`theme.py` `STICK_SPEED_RATE`, `_advance`).
- With motion off, the wave phase and drift stop and lit sparks hold (`effect.py` `compute`, lines 207-211 and 319-327). Steer and shift still move the frozen pattern (`effect.py` `compute`, `travel`).
- Touching the centre stick takes it back from a USB flight stick at once (`theme.py` `_grab`, `joy_owns_c`).
- The gland toggles REVERSE, which flips the travel direction (`theme.py` `_activate`; `effect.py` `compute`, line 205).
