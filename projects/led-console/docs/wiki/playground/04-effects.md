# Light Playground 4: Effects

| Part | Video | Length |
|---|---|---|
| 4a Effects and Draw again | [04a-effects-and-draw-again.mp4](https://github.com/bottobot/ResumeDash/releases/download/led-console-v1.0/playground-04a-effects-and-draw-again.mp4) · [captions](../../videos/playground/04a-effects-and-draw-again.srt) · [script](../../videos/playground/04a-effects-and-draw-again.md) | 1:23 |
| 4b Solid, Chase, Meteor, Sparkle | [04b-colour-effects.mp4](https://github.com/bottobot/ResumeDash/releases/download/led-console-v1.0/playground-04b-colour-effects.mp4) · [captions](../../videos/playground/04b-colour-effects.srt) · [script](../../videos/playground/04b-colour-effects.md) | 1:07 |
| 4c Six more effects | [04c-own-colour-effects.mp4](https://github.com/bottobot/ResumeDash/releases/download/led-console-v1.0/playground-04c-own-colour-effects.mp4) · [captions](../../videos/playground/04c-own-colour-effects.srt) · [script](../../videos/playground/04c-own-colour-effects.md) | 1:58 |

Effects plays ready-made moving light on the whole strip instead of the drawing. Ten are offered, from the child page's Effects button or from Grown-ups > Effects. Four use the colour picked before; six bring their own; three of those follow the strip's shape.

## Steps

### 4a: Effects and Draw again
1. Tap Effects. Ten effect buttons cover the drawing well; the strip still shows the drawing until you pick one.
2. Tap Rainbow. The whole strip plays a rainbow. The title becomes "Enjoy the light!", and the colours, Undo and Start over go away.
3. Tap Light on. The rainbow stops: the strip goes dark.
4. Tap Light off. The rainbow is back. Here the power is cut while the rainbow plays. Power back: the rainbow plays again.
5. Tap Draw again. The drawing is back, as it was, even after the power cut. Undo is grey: nothing to undo yet. Some effects use the picked colour.
6. Tap Blue.
7. Tap Effects.
8. Tap Solid. The whole strip turns blue.
9. Tap Effects. The current effect has a white frame.
10. Tap Effects again. The list closes. Nothing changed.

Recap: Effects plays light; Draw again brings the drawing back.

### 4b: Solid, Chase, Meteor, Sparkle
Four effects play in the colour picked before Effects.

1. Tap Effects.
2. Tap Solid. The whole strip is one steady colour.
3. Tap Effects.
4. Tap Chase. A block of colour runs along the strip. At the end it starts again at the beginning.
5. Tap Effects.
6. Tap Meteor. A bright head with a fading tail, faster.
7. Tap Effects.
8. Tap Sparkle. Single LEDs flash and fade at random. To change the colour, go back to drawing first.
9. Tap Draw again.
10. Tap Orange.
11. Tap Effects.
12. Tap Meteor. The meteor is orange now.

Recap: pick the colour, then the effect.

### 4c: Six more effects
These six bring their own colours: the picked colour does not matter.

1. Tap Effects.
2. Tap Gradient. Red at the start, yellow in the middle, blue at the end. It holds still.
3. Tap Effects.
4. Tap Rainbow. Every colour, scrolling slowly toward the start.
5. Tap Effects.
6. Tap Fire. Red and orange embers, brightest toward the far end. The embers shift slowly, over seconds.
7. Tap Effects.
8. Tap Rings. Colour rings spread out from the middle of the panel.
9. Tap Effects.
10. Tap Wave. Colour bands sweep across from left to right.
11. Tap Effects.
12. Tap Plasma. Warm patches of colour drift slowly.

The last three follow where each LED is on the screen. Wave and Rings again, on a strip laid in a circle:

13. Tap Grown-ups.
14. Tap Shape setup.
15. Tap Presets.
16. Tap Circle.
17. Tap Use shape.
18. Tap Done.
19. Tap Effects.
20. Tap Wave. The two sides of the circle light alike: bands move outward from LED 150 (on the left of the circle) both ways, to LED 0 and LED 299 (on the right).
21. Tap Effects.
22. Tap Rings. On a circle every LED is the same distance from the middle, so the whole strip pulses together, bright then dark.

Recap: these six ignore the picked colour; the last three follow the shape.

## Reference

| Button | Effect (`src/effects/`) | On the strip, at its defaults | Picked colour |
|---|---|---|---|
| Solid | `solid` (`index_effects.py`) | one steady colour | yes |
| Gradient | `gradient` | #ff0044 at the start, #ffcc00 in the middle, #00aaff at the end; still (speed 0) | no |
| Rainbow | `rainbow` | one full rainbow along the strip, scrolling 0.2 of the strip a second toward the start | no |
| Chase | `chase` | a block 12 % of the strip long moving 0.4 of the strip a second toward the end, wrapping | yes |
| Sparkle | `sparkle` | random LEDs flash and fade (decay 3 a second); many at once | yes |
| Meteor | `meteor` | a head moving 0.7 of the strip a second toward the end, with a tail that fades exponentially: 37 % of the head after 0.25 of the strip. The tail never ends and wraps faintly (`MeteorEffect`) | yes |
| Fire | `fire` | noise through a black-red-orange-yellow-white palette, hotter toward the end, moving slowly | no |
| Rings | `radial_wave` (`spatial_effects.py`) | rings 4 per unit of distance from the fixed point (0.5, 0.5), the middle of the drawing area, moving outward | no |
| Wave | `linear_wave` | bands along the x axis; the repeat length (band plus gap) is 0.3, moving 0.15 per second in x (0.5 repeats a second), left to right (`LinearWaveEffect`, `wavelength`, `speed`) | no |
| Plasma | `plasma` | warm palette noise drifting | no |

## Good to know
- Choosing an effect sets layer 0 to that effect with its defaults, copies the picked colour into it if it has a colour, and resets hue shift to 0 and speed to 1 (`src/ui/playground_tools.py` `PlaygroundTools.action`). It is the same code from the child list and from Grown-ups.
- Rings, Wave and Plasma read each LED's position from the shape map, so Shape setup changes them: on a circle every LED is the same distance from the middle, and Rings lights the whole strip at once ([video 6a](06-shape-setup.md)). The others follow LED order only.
- The origin of Rings is the fixed point (0.5, 0.5), the middle of the drawing area, not the middle of the shape. Hand-drawn paths are not refitted to it (`src/effects/spatial_effects.py` `RadialWaveEffect`, `origin_x` / `origin_y` defaults; `PlaygroundTools.tick`, shape branch).
- The playing effect, the effect view and the drawing all survive a restart. Draw again brings the drawing back (`PlaygroundUI.adopt_active` keeps `playground_paint` in settings; `PlaygroundUI.__init__` restores it when `playground_view` is `animate`).
- While an effect plays, the grey line in the well reads "Your drawing is kept for later" (`PlaygroundUI._build_chrome`, `kept_hint`).
- Effects have no settings in Playground: speed, width and the rest are the defaults.
