# Helm Desk 10: Pulse, Jellyfish, Thirds and Reset

Pulse makes the whole strip breathe on a steady cosine clock. The coupling dial ties the strip to the bell of the right jellyfish jar. The three strip-third switches mask parts of the strip. Three quick taps on the left jar reset every setting to its default.

## Videos

| Part | Video | Length | Captions | Script |
|---|---|---|---|---|
| 10: Pulse, Jellyfish, Thirds and Reset | [10-pulse-thirds-and-life.mp4](https://github.com/bottobot/ResumeDash/releases/download/led-console-v1.0/helm_desk-10-pulse-thirds-and-life.mp4) | 1:49 | [srt](../../videos/helm_desk/10-pulse-thirds-and-life.srt) | [md](../../videos/helm_desk/10-pulse-thirds-and-life.md) |

## Steps
1. Tap pulse (`tog_u5`). The strip swells and dims, over and over.
2. Turn depth (`knob_m1`) fully up. Full depth: each breath dims right down to dark.
3. Turn rate (`knob_m0`) up. Faster breaths.
4. Tap the motion switch (`tog_u1`). Motion off: the band stops, but the breathing goes on.
5. Tap motion again.
6. Tap pulse again. Pulse off: the breathing stops.
7. Turn coupling (`knob_rl`) fully up. At zero, as before, the strip ignores the jellyfish.
8. Tap the right jellyfish jar (`jelly_r`). The jar pulses hard, and the strip dims with it.
9. Tap the first strip-third switch (`tog_l0`).
10. Tap the third strip-third switch (`tog_l2`). Both outer thirds go dark; the middle stays lit.
11. Tap the left jellyfish jar three times quickly. Every setting is back to its default: violet to warm white, all lit. Stop at three: a fourth quick tap in the same square opens the System menu.

Recap: pulse to breathe, jellyfish to live, thirds to mask, three taps to reset.

## Reference
| Control | Where | Gesture | Range | Default |
|---|---|---|---|---|
| Pulse (`tog_u5`) | Upper row, 6th switch | Tap, or a vertical flick | Off / Cosine breath | Off (`False`) |
| Pulse rate (`knob_m0`) | Lower centre-left, 1st dial | Drag round; tap +10 % | `0.1..2.0` Hz | `0.50` Hz |
| Pulse depth (`knob_m1`) | Lower centre-left, 2nd dial | Drag round; tap +10 % | `0..1`: how far each breath dims (1 is down to dark) | `0.60` |
| Coupling (`knob_rl`) | Lower right, large dial | Drag round; tap +10 % | `0..1`: the bell dims the strip by up to 35 % x coupling | `0.30` |
| Right jar (`jelly_r`) | Upper far right | Tap | Triggers a 4 s agitation clip and a strong bell contraction | Momentary |
| Strip thirds (`tog_l0..2`) | Mid left, 3 switches | Tap, or a vertical flick | First, middle and last third on or off | All on (`True`) |
| Left jar (three taps) | Top-left 220 x 220 px square | Three quick taps: each within 1.5 s of the last, and 5 s in all. Stop at three: a fourth quick tap opens the System menu | Resets all 37 parameters (`reset_lights`) | — |

## Good to know
- Pulse uses elapsed time, not the motion phase, so it keeps breathing with MOTION off (`effect.py` `compute`, lines 200-201).
- The strip follows the mean bell of the two jars. So one startled jar dims the strip by about a third at most, and at any coupling above 0 the strip also dims a little as the jars breathe at rest (`theme.py` `_live`; `effect.py` `compute`, line 202).
- The left jar (`jelly_l`) is not a touch control. Its corner square is the reset code: three taps reset the desk, and a fourth quick tap in the square opens the System menu (exit code 43) (`theme.py` module docstring; `main.py` `handle_event`; `multi/corner_code.py` `TAPS`, `GAP_S`, `TOTAL_S`).
- The thirds are `i * 3 // n` LEDs each, so 40 LEDs per third on a 120-LED strip (`effect.py` `HelmEffect.__init__`).
