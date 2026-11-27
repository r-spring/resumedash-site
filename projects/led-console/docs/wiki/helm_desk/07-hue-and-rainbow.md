# Helm Desk 7: Helm Wheel, Spread, Drift and Rainbow

The helm wheel turns every colour round the colour circle. The spread dial fans the colours out from one end of the strip to the other, the pink gauge makes the colours drift by themselves, and the spectrum switch replaces the two-colour blend with a full rainbow.

## Videos

| Part | Video | Length | Captions | Script |
|---|---|---|---|---|
| 7: Helm Wheel, Spread, Drift and Rainbow | [07-hue-and-rainbow.mp4](https://github.com/bottobot/ResumeDash/releases/download/led-console-v1.0/helm_desk-07-hue-and-rainbow.mp4) | 1:37 | [srt](../../videos/helm_desk/07-hue-and-rainbow.srt) | [md](../../videos/helm_desk/07-hue-and-rainbow.md) |

## Steps
1. Drag the helm wheel clockwise. The whole strip turns from blue to pink.
2. Tap the wheel rim three times. Each tap turns it a small step, 15 degrees: now orange.
3. Fling the wheel, then touch it. The touch stops the spin at once.
4. Turn spread (`knob_l2`) up a little. The colour shifts from end to end, like a sunset along a shelf.
5. Turn spread back to zero.
6. Turn the pink gauge (`gauge_pink`) up. The colours cycle by themselves, with no hand on the wheel. The galaxy porthole spins faster with it.
7. Tap the motion switch (`tog_u1`). Motion off: the drift stops too.
8. Tap motion again.
9. Tap the pink gauge twice. Each tap steps it up; past the top it drops to zero, and the colour holds.
10. Tap the spectrum switch (`tog_u3`). A rainbow runs along the strip, toward its start.
11. Tap the brass key (`key`). Still a rainbow: the key does nothing while spectrum is on.
12. Tap the key again.

Recap: wheel to choose, spread to fan, drift to cycle, spectrum for a rainbow.

## Reference
| Control | Where | Gesture | Range | Default |
|---|---|---|---|---|
| Helm wheel (`wheel`) | Upper centre | Drag the rim (more than 8 px from the hub) to turn. A tap under 0.25 s nudges 15 degrees. A brisk fling coasts (time constant 0.35 s, up to 900 degrees a second); touch the rim to stop it | `hue` `-180..180` degrees, wrapped | `+18` degrees |
| Spread (`knob_l2`) | Mid left, 3rd dial | Drag round; tap +10 % | `spread` `0..1`: at 1, the hue turns a full 360 degrees from one end to the other | `0.0` |
| Pink gauge (`gauge_pink`) | Right of centre stick | Drag round; a tap adds 0.15 (above 0.90 it wraps to 0) | `drift` `0..1` (0.11 turns a second at 1) | `0.0` |
| Spectrum (`tog_u3`) | Upper row, 4th switch | Tap, or a vertical flick | Two-colour blend / HSV rainbow | Blend (`False`) |

## Good to know
- At drift 1.0 the colours complete a turn about every 9.1 s (0.11 turns a second). The galaxy spins from 0.3 to 1.8 times its loop rate (`effect.py` `compute`, `drift_phase`; `theme.py` `_live`). With MOTION off the drift stops (`effect.py` `compute`, lines 207-211).
- The turn applies to the blend and the floor. Sparkles and the wash are added after it, so they keep their own colours (`effect.py` `compute`, lines 279-301 and 303-340).
- With SPECTRUM on, START, END, SOFTNESS, FLOOR, the floor pigment and CHASE are ignored. WIDTH and BANDS still set how many rainbows there are, and speed, steer, shift, reverse, motion, mirror, wash, sparkle, thirds and the brightness terms still apply (`effect.py` `compute`, lines 199-212 and 233-238).
- The rainbow runs toward LED 0 with REVERSE off, opposite to the bands (`effect.py` `compute`, lines 234-235).
- A tap on a coasting wheel stops it and adds no nudge. Once a coast has finished, a tap nudges 15 degrees (`theme.py` `_grab`, `_release`, `_advance`).
