# Engine Bay 6: The four knobs

Four knobs along the bottom right of the photo shape the light: SATURATION (how colourful), WIDTH (how long the bright patch is), BLOOM (how strong the whole light is) and SPARKLE (white glints). They have no labels on the photo; the left column names each one when it is touched. Tap a knob to step it; hold it to sweep it up and down.

## Videos

| Part | Video | Length | Captions | Script |
|---|---|---|---|---|
| 6a: SATURATION and WIDTH | [06a-saturation-width.mp4](https://github.com/bottobot/ResumeDash/releases/download/led-console-v1.0/engine_bay-06a-saturation-width.mp4) | 1:11 | [srt](../../videos/engine_bay/06a-saturation-width.srt) | [md](../../videos/engine_bay/06a-saturation-width.md) |
| 6b: BLOOM and SPARKLE | [06b-bloom-sparkle.mp4](https://github.com/bottobot/ResumeDash/releases/download/led-console-v1.0/engine_bay-06b-bloom-sparkle.mp4) | 1:10 | [srt](../../videos/engine_bay/06b-bloom-sparkle.srt) | [md](../../videos/engine_bay/06b-bloom-sparkle.md) |

## Steps

### 6a: SATURATION and WIDTH
(MOTION is held here, so the bright patch stays still.)
1. Tap the SATURATION knob (the first, purple): it steps down a tenth, to 82 %.
2. Hold it: held, it sweeps down to 0, then turns back up. At low SATURATION the colours fade towards white.
3. Tap it: a tap that would go below 15 % jumps back to 100 %.
4. Hold the WIDTH knob (the second, turquoise): swept up, the patch stretches. The amber label means a longer patch draws more, so the console dims the strip.
5. Tap it: past 100 %, a tap wraps to 15 %.
6. Tap the MOTION switch: running again.

Recap: SATURATION sets how colourful; WIDTH sets how long the patch is. Short and colourful for a chase; long and pale for a soft glow.

### 6b: BLOOM and SPARKLE
1. Tap the BLOOM knob (the third): a tap steps up a tenth, to 100 %, the top.
2. Tap it again: past the top, a tap wraps to 15 %, a dim glow.
3. Hold it: it sweeps back up to a strong glow.
4. Hold the SPARKLE knob (the small fourth): at the top, white glints run all along the strip. The amber label means glints draw current, so the console dims the strip more.
5. Tap it: past the top, a tap wraps to 15 %: faint glints, about 250 a second along the 565 LEDs.
6. Hold it up to the top, then down to 0 %: no glints at all.

Recap: BLOOM sets the glow; SPARKLE sets the glints. Keep BLOOM high and use THRUST for brightness; SPARKLE to taste.

## Reference
| Knob | Order on the photo | What it does | Tap | Hold sweeps | Default |
|---|---|---|---|---|---|
| SATURATION | 1st (left, purple) | How colourful both colours are; at 0 the light is white | -10 %; a tap that would go below 15 % goes to 100 % instead (from anything under 25 %) | down first | 92 % |
| WIDTH | 2nd (turquoise) | Length of the bright patch; with SPECTRUM, how many rainbows | +10 %, past 100 % back to 15 % | up first | 38 % |
| BLOOM | 3rd (purple) | Strength of the whole light, glints included | as WIDTH | up first | 90 % |
| SPARKLE | 4th (small, purple) | How often white glints appear and how bright they are | as WIDTH | up first | 18 % |

## Good to know
- A hold starts sweeping after 0.4 s, at half the range a second, and bounces at 0 % and 100 % (`theme.py` `_advance`). A press shorter than 0.4 s is a tap, acted on at release (`_release`).
- Only a hold can bring a knob to 0; a tap never does. WIDTH, BLOOM and SPARKLE wrap to 15 %; SATURATION wraps to 100 % (`_step_knob`).
- The bright patch is (0.06 + 0.42 x WIDTH) of the strip either side of its centre; the rest of the strip still glows at 22 % (`effect.py` `compute`).
- Glints appear at about 3 x SPARKLE per LED per second and fade over about 0.2 s; their brightness is SPARKLE x BLOOM. While MOTION is held they freeze: no new glints and no fading, but glints already lit stay lit (`effect.py` `compute`: decay and spawn only when `dt` > 0).
- With the default 565 LEDs on 5.6 A, the power limit takes back most of what SATURATION, WIDTH or SPARKLE add in current: at full SPARKLE the power limit dims the whole strip a lot.
