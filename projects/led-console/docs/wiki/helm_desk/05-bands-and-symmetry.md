# Helm Desk 5: Bands, Width, Softness and Mirror

The right flight stick sets how many bands divide the strip and where they sit. The width and softness dials set how thick each band is and how sharp its edges look. The mirror switch folds the pattern at the middle of the strip. The motion switch is off at the start of the video, so each change is easy to see.

## Videos

| Part | Video | Length | Captions | Script |
|---|---|---|---|---|
| 5: Bands, Width, Softness and Mirror | [05-bands-and-symmetry.mp4](https://github.com/bottobot/ResumeDash/releases/download/led-console-v1.0/helm_desk-05-bands-and-symmetry.mp4) | 2:33 | [srt](../../videos/helm_desk/05-bands-and-symmetry.srt) | [md](../../videos/helm_desk/05-bands-and-symmetry.md) |

## Steps
1. Flick the right stick up twice. Three bands now. The far-left stick only copies the right one; it takes no touch.
2. Flick it up three more times. Six bands: the most there can be.
3. Flick it up once more. Still six.
4. Flick it down three times. Back to three.
5. Hold the right stick right. Right slides the bands toward the far end.
6. Hold it left. Left slides them back.
7. Hold it right for eight seconds. After 24 steps the bands are back where they started.
8. Turn width (`knob_b1`) down. Thin bands, wide dark gaps.
9. Turn width fully up. Wide bands nearly meet.
10. Turn width back to the middle.
11. Turn softness (`knob_l1`) down. Zero: hard, sharp edges, like blocks.
12. Turn softness up. Full: each band fades out gently.
13. Tap the spectrum switch (`tog_u3`).
14. Turn softness down. In the rainbow, softness changes nothing.
15. Tap the spectrum switch again.
16. Tap the mirror switch (`tog_u4`). Each half now holds three bands, one the mirror of the other.
17. Tap the motion switch. Waves now run in from both ends to the middle.
18. Tap the gland, which reverses travel. Reversed: they run out from the middle to both ends.

Recap: few wide soft bands feel calm; many thin sharp ones feel busy. Use mirror when the strip runs both ways from the middle of a shelf.

## Reference
| Control | Where | Gesture | Range | Default |
|---|---|---|---|---|
| Right stick N/S (`stick_r`) | Mid right | Flick: one band; hold: three steps a second | `bands` `1..6` | `1` |
| Right stick E/W (`stick_r`) | Mid right | Flick or hold: one step of 1/24 of a band period; wraps after 24 steps | `shift` `0..1` | `0.0` |
| Width (`knob_b1`) | Bottom row, 2nd dial | Drag round; tap +10 % | `width` `0..1` | `0.38` |
| Softness (`knob_l1`) | Mid left, 2nd dial | Drag round; tap +10 % | `softness` `0..1` | `0.50` |
| Mirror (`tog_u4`) | Upper row, 5th switch | Tap, or a vertical flick | Off / Centre fold | Off (`False`) |

## Good to know
- `stick_l` (far left) is not a touch control. It copies the pose of `stick_r` (`theme.py` `_push_poses`, `_push_stick` with `('stick_r', 'stick_l')`; `stick_l` is not in `TOUCH`).
- Six bands is the most. A further step up does nothing (`theme.py` `_stick_step`, `max(1, min(6, ...))`).
- Shift counts in 24ths of one band period, not of the strip, and wraps after 24 steps (`theme.py` `_stick_step`; `effect.py` `compute`, line 212).
- Band edges are straight fades. Softness 0 gives sharp edges; softness 1 gives a linear fade from each band's centre (`effect.py` `compute`, lines 258-263).
- With MIRROR on, each half of the strip holds BANDS bands (`effect.py` `compute`, lines 225-229).
- With REVERSE off, mirrored waves run inward, from both ends to the middle. With REVERSE on, they run outward (`effect.py` `compute`: direction at line 205, travel at line 212, mirror at lines 225-229, band phase at lines 254-256).
- BANDS, WIDTH and SOFTNESS are ignored while CHASE is on; the comet heads and tails take their place (`effect.py` `compute`, lines 240-252).
- With SPECTRUM on, SOFTNESS changes nothing. With SPECTRUM on, WIDTH sets how many rainbow cycles span the strip: (0.4 + 2.6 x width) x bands (`effect.py` `compute`, lines 233-238).
