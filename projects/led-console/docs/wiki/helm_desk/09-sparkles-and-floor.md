# Helm Desk 9: Sparkles, Gem Burst and Floor

Sparkle adds glints over the bands, the gem button fires a full-strip flash on demand, and the floor dial fills the dark gaps between the bands with colour. Two dials, the gem button, the floor dial and the eighteen jacks on the lower-left patch board make up this layer.

## Videos

| Part | Video | Length | Captions | Script |
|---|---|---|---|---|
| 9: Sparkles, Gem Burst and Floor | [09-sparkles-and-floor.mp4](https://github.com/bottobot/ResumeDash/releases/download/led-console-v1.0/helm_desk-09-sparkles-and-floor.mp4) | 1:48 | [srt](../../videos/helm_desk/09-sparkles-and-floor.srt) | [md](../../videos/helm_desk/09-sparkles-and-floor.md) |

## Steps
1. Turn sparkle (`knob_b3`) up a little. Short white glints pop up all along the strip. In the videos, an amber label says bright sparks are dimmed a little to protect the LEDs.
2. Turn decay (`knob_rs`) up. Each spark fades slowly, so more glow at once.
3. Tap the red jack in the top row of the left patch board (`jack_a2`). The sparks turn red.
4. Tap the first strip-third switch (`tog_l0`). A dark third gets no sparks.
5. Tap it again.
6. Tap the black jack in the top row (`jack_a8`). Black: no sparks at all.
7. Tap the red jack again (`jack_a2`).
8. Turn sparkle down to zero.
9. Tap the gem (`btn_gem`). The strip flashes red and fades, and both jellyfish jars stir. The gem fires as the finger lifts.
10. Tap the motion switch (`tog_u1`).
11. Tap the gem again. Motion off: the sparks hold; they fade only once motion is back.
12. Tap motion again. Motion on: they fade.
13. Turn the floor dial (`knob_l0`) up. The gaps glow with the band colours.
14. Tap the amber jack in the bottom row (`jack_b5`). The gaps glow amber.
15. Tap the black jack in the bottom row (`jack_b8`). Black: the gaps echo the band colours again.

Recap: sparkle for shimmer, the gem for accents, floor so the walls stay lit.

## Reference
| Control | Where | Gesture | Range | Default |
|---|---|---|---|---|
| Sparkle (`knob_b3`) | Bottom row, 4th dial | Drag round; tap +10 % | `0..1`: how often sparks appear. Each spark starts at full brightness | `0.18` |
| Decay (`knob_rs`) | Right of the sparkle dial | Drag round; tap +10 % | `0..1`: how long each spark lingers | `0.50` |
| Sparkle jacks (`jack_a0..8`) | Left patch board, top row | Tap | Warm White, Lime, Red, Lavender, Sky, Amber, Pink, Cyan, Black | Warm White (`#fff6ee`) |
| Gem (`btn_gem`) | Upper left (389, 212) | Tap; fires as the finger lifts | Every spark to full, and both jars stir | Momentary |
| Floor (`knob_l0`) | Mid left, 1st dial | Drag round; tap +10 % | `0..1`: the minimum level in the gaps | `0.22` |
| Floor jacks (`jack_b0..8`) | Left patch board, bottom row | Tap | The same 9 colours (Black echoes the band colours) | Black (`#000000`) |

The colour names in this table are descriptive. The code stores only the hex values.

## Good to know
- The dial sets how often a lit LED starts a spark: each frame a lit LED has a chance of sparkle x dt x 14, so the default 0.18 fires each LED about 2.5 times a second. Every spark starts at full, whatever the dial says (`effect.py` `compute`, lines 316-324).
- A spark fades by a factor of e every 1 / (2 + 8 x (1 - decay)) seconds: every 0.1 s at decay 0 and every 0.5 s at decay 1 (`effect.py` `compute`, line 318).
- The floor colour turns with the wheel, drift and spread. The sparkle colour does not: sparks are added after the hue turn (`effect.py` `compute`, lines 279-301 and 330-334).
- With MOTION off, lit sparks neither appear nor fade, so a gem press holds the strip at full spark colour until motion is back. Sparks never appear in a dark third (`effect.py` `compute`, lines 316-327).
- A black sparkle pigment (`jack_a8`) makes the sparks black, so none show (`effect.py` `LEFT`, `compute`, lines 330-334).
- With the floor pigment black, the gaps show a dim copy of the band colours (`effect.py` `compute`, lines 279-287).
- The gem sets every spark to full at once and startles both jars (`effect.py` `burst`; `theme.py` `_press_button`).
