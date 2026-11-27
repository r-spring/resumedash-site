# Studio 6: The ten effects, SPEED and INTENSITY

Every block on the timeline plays one of ten effects: the effect is what the block's stretch of strip looks like. You choose it on the EFFECT tab of the block editor, the drawer that opens on the right of the SHOW page when you tap a block. Two sliders under the effect buttons, SPEED and INTENSITY, shape the effect, and what each does depends on the effect: for most, SPEED moves the pattern and INTENSITY sizes it. Every change shows on the strip at once, whether the show is playing or stopped, and is saved with the show.

## Videos

| Part | Video | Length | Captions | Script |
|---|---|---|---|---|
| 6a: Solid and Gradient | [06a-solid-and-gradient.mp4](https://github.com/bottobot/ResumeDash/releases/download/led-console-v1.0/studio-06a-solid-and-gradient.mp4) | 2:26 | [srt](../../videos/studio/06a-solid-and-gradient.srt) | [md](../../videos/studio/06a-solid-and-gradient.md) |
| 6b: Rainbow and Wave | [06b-rainbow-and-wave.mp4](https://github.com/bottobot/ResumeDash/releases/download/led-console-v1.0/studio-06b-rainbow-and-wave.mp4) | 1:56 | [srt](../../videos/studio/06b-rainbow-and-wave.srt) | [md](../../videos/studio/06b-rainbow-and-wave.md) |
| 6c: Pulse and Chase | [06c-pulse-and-chase.mp4](https://github.com/bottobot/ResumeDash/releases/download/led-console-v1.0/studio-06c-pulse-and-chase.mp4) | 1:52 | [srt](../../videos/studio/06c-pulse-and-chase.srt) | [md](../../videos/studio/06c-pulse-and-chase.md) |
| 6d: Comet and Twinkle | [06d-comet-and-twinkle.mp4](https://github.com/bottobot/ResumeDash/releases/download/led-console-v1.0/studio-06d-comet-and-twinkle.mp4) | 1:50 | [srt](../../videos/studio/06d-comet-and-twinkle.srt) | [md](../../videos/studio/06d-comet-and-twinkle.md) |
| 6e: Fire and Plasma | [06e-fire-and-plasma.mp4](https://github.com/bottobot/ResumeDash/releases/download/led-console-v1.0/studio-06e-fire-and-plasma.mp4) | 1:49 | [srt](../../videos/studio/06e-fire-and-plasma.srt) | [md](../../videos/studio/06e-fire-and-plasma.md) |

## Steps

Every part starts the same way: on the SHOW page (Warm lamp, one block over the whole strip), tap the block. The block editor opens on the right, on its EFFECT tab. Tap an effect button; drag SPEED or INTENSITY along its bar (0 at the left, 255 at the right; the number at the right end shows the value). "Toward the end" means toward the lane's last LED, the right of the LED STRIP band.

The steps in 6a assume a 300-LED strip, master brightness 145 and a SUPPLY of 8000 mA, so the power limit does not dim the strip. The other parts use brightness 200 and a SUPPLY of 5.6 A on a 300-LED strip, where the power limit dims some effects (see Good to know).

### 6a: Solid and Gradient
1. Tap the block. The block editor opens. Solid is lit: the whole lane shows one colour, the FX colour, which is the block's first colour.
2. Drag INTENSITY to 0: the strip dims to a fifth.
3. Drag INTENSITY to 255: full brightness again.
4. Drag SPEED to 255: the colour drifts round the colour wheel, one full turn every 8 seconds.
5. Drag SPEED to 128: a new block starts at 128, and Solid still drifts, a turn in 17 seconds.
6. Drag SPEED to 0: the drift stops, and the strip shows the FX colour again. Use Solid for plain light, with SPEED at 0 to hold its colour.
7. Tap Gradient: the three colours, orange, dark brown and cream, blend along the lane.
8. Drag SPEED to 128: at 128 it stands still, orange at the start of the lane and cream at the end.
9. Drag SPEED to 255: above 128 it scrolls toward the start.
10. Drag SPEED to 150: slower, because the nearer 128, the slower the scroll. Scrolling wraps the colours: cream meets orange at a sharp edge.
11. Drag SPEED to 0: below 128 it scrolls the other way.
12. Drag INTENSITY to 0: no change. Gradient ignores INTENSITY.

Use Gradient for a sunset shelf: still at 128, drifting further out. Solid is one colour; Gradient is three, blended and scrolled.

### 6b: Rainbow and Wave
(The block starts at SPEED 0 and INTENSITY 0.)
1. Tap the block. The block editor opens.
2. Tap Rainbow: the colour wheel, nearly two and a half times over. The console dims the strip to protect the supply.
3. Drag INTENSITY to 255: it stretches, so a third of the wheel fills the lane.
4. Drag SPEED to 128: still at 128.
5. Drag SPEED to 255: above 128 it scrolls toward the start.
6. Drag SPEED to 0: below 128, toward the end.

Use Rainbow for a party: stretched wide, scrolling slowly.

7. Tap Wave: ten bright bands, with dark gaps between.
8. Drag INTENSITY to 0: INTENSITY is the wave length, so now one long wave.
9. Drag INTENSITY to 128: two waves, running toward the start.
10. Drag SPEED to 255: above 128 they run toward the end, the opposite of Rainbow.
11. Drag SPEED to 128: still again.

Each band shades purple to yellow; the colour slots play no part. Use Wave for lively light, like behind a television during music. Rainbow and Wave: INTENSITY sizes the pattern, SPEED moves it.

### 6c: Pulse and Chase
(The block starts at SPEED 0 and INTENSITY 128.)
1. Tap the block. The block editor opens.
2. Tap Pulse: rings mirrored round the middle of the lane, moving in toward it.
3. Drag INTENSITY to 0. At moments the console dims the strip to protect the supply. INTENSITY is how many: now half a ring each side.
4. Drag INTENSITY to 255: seven rings each side.
5. Drag SPEED to 128: still at 128.
6. Drag SPEED to 255: above 128 the rings spread out from the middle. Use Pulse to draw the eye to the middle, over a bed or mirror.
7. Tap Chase: a stretch of the FX colour, the block's first colour, runs round the lane. It is half the lane wide; the rest is unlit.
8. Drag INTENSITY to 0: narrow. INTENSITY sets the width.
9. Drag SPEED to 128: at 128 it stands still, so park it where you want it.
10. Drag SPEED to 0: below 128 it runs toward the start. Use Chase to lead the eye along a path, say to a door.

Pulse: rings round the middle. Chase: one stretch running round.

### 6d: Comet and Twinkle
(The block starts at SPEED 0 and INTENSITY 60.)
1. Tap the block. The block editor opens.
2. Tap Comet.
3. Drag SPEED to 255: a head in the FX colour, the block's first, with a fading tail.
4. Drag INTENSITY to 255: INTENSITY is the tail, so it fills the lane.
5. Drag INTENSITY to 0: a short tail, a quick streak.
6. Drag SPEED to 128: still at 128.
7. Drag SPEED to 0: below 128 it turns back, with its tail behind. Use Comet for a shooting star; the side of 128 sets the way.
8. Tap Twinkle: LEDs flash in the FX colour and fade fast. This is with the Slots palette, the default; a named palette gives each twinkle one of its colours (see Studio 7).
9. Drag SPEED to 255. The console dims the strip to protect the supply. SPEED is how many: now nearly every light is lit.
10. Drag SPEED to 0: back to a sprinkle.
11. Drag INTENSITY to 255: INTENSITY is how long: each fades over about three seconds.

Use Twinkle for a starry sky: low SPEED, high INTENSITY. Comet: INTENSITY is the tail. Twinkle: SPEED how many, INTENSITY how long.

### 6e: Fire and Plasma
(The block starts at SPEED 0 and INTENSITY 0.)
1. Tap the block. The block editor opens.
2. Tap Fire: flickering flame colours. At INTENSITY 0, dim red embers.
3. Drag INTENSITY to 255. The console dims the strip to protect the supply. INTENSITY is the heat: yellow and white, hottest in the far half.
4. Drag SPEED to 255: SPEED is the flicker, now fast.
5. Drag SPEED to 0: slow at 0, but never still.

Use Fire for a fireplace: low SPEED, middling heat.

6. Tap Plasma: patches of colour, slowly drifting.
7. Drag SPEED to 255: above 128 it drifts toward the start.
8. Drag SPEED to 128: still at 128.
9. Drag INTENSITY to 0: INTENSITY is the patch size, so now a few large patches.
10. Drag INTENSITY to 255: back to small, busy patches.

Its colours come from the palette chips: video 7b. Use Plasma for a slow, calm background: large patches, SPEED near 128. Fire: INTENSITY heat, SPEED flicker. Plasma: SPEED drifts, INTENSITY sizes.

## Reference

The editor's EFFECT tab, top to bottom: the ten effect buttons (the lit one is the block's effect); SPEED; INTENSITY; the twelve palette chips ([Studio 7](07-palettes.md)); then FADE, DUP, DELETE, DONE ([Studio 9](09-fade-dup-delete-done.md)).

| Control | Range | Default for a new block |
|---|---|---|
| Effect buttons | Ten effects, one lit | The last effect tapped in the editor (Solid at first) |
| SPEED | 0 to 255, number at the bar's right end | 128 |
| INTENSITY | 0 to 255, number at the bar's right end | 128 |

What each effect shows and what the two sliders change, on a lane of any length. The figures come from `effect_params` in `multi_console/programs/studio/mapping.py` and the effects in `effects/`. Counts are for a 300-LED strip.

| Effect | What it shows | SPEED | INTENSITY | Colours used |
|---|---|---|---|---|
| Solid | The whole lane in one colour | Hue drift round the colour wheel: none at 0, about one turn in 17 s at 128 (where new blocks start), one turn in about 8 s at 255 | Brightness: a fifth at 0, full at 255 | FX |
| Gradient | The colours blended along the lane. At 128 the first colour is at the start and the last at the end, with no edge; while it scrolls, the colours wrap at a sharp edge (last colour meets the first) | Still at 128. Above 128 toward the start, below toward the end; up to 0.55 of the lane a second | Nothing | FX, BG, CS, or the palette |
| Rainbow | The colour wheel laid along the lane | Scroll: still at 128; above toward the start, below toward the end; at either end the whole wheel passes a point in 1.4 s | How much of the wheel fits: 2.4 wheels at 0, a third of one at 255 | None |
| Wave | Bright bands with dark gaps, each shading purple, red, yellow | Travel: still at 128; above toward the end, below toward the start (the opposite of Rainbow); up to 1.4 waves a second past a point | Wave length: 0.9 of the lane at 0 (one long wave), a tenth at 255 (ten waves) | None |
| Pulse | The same bands as rings mirrored round the middle of the lane | Still at 128; above, rings spread out from the middle; below, they move in; up to 1.4 rings a second | Rings each side: half a ring at 0, seven at 255 | None |
| Chase | A stretch of colour running round an unlit lane | Still at 128; above toward the end, below toward the start; up to 1.3 laps a second | Width: about 6 % of the lane at 0 (4 % plus soft edges), about half at 255 | FX |
| Twinkle | LEDs light at random and fade | How many: a sprinkle at 0 (about one LED in four lights each second), nearly every LED lit at 255 | How long each glows: gone in a third of a second at 0, a fade of about 3 s at 255 | FX with the Slots palette; with any other palette, one of that palette's colours at random |
| Comet | A bright head with a fading tail, running round the lane | Above 128 toward the end, tail behind, up to 1.6 laps a second; still at 128; below 128 toward the start, tail behind, up to 1.6 laps a second | Tail: short at 0, the whole lane at 255 | FX |
| Fire | Flickering flame colours, dark red to white; the far half of the lane runs hotter | Flicker: slow at 0 but never still, fast at 255 | Heat: dim red embers at 0, yellow and white at 255, hottest in the far half | None (its own flame colours) |
| Plasma | Patches of colour, drifting and slowly changing | Drift: still at 128; above toward the start, below toward the end; about 0.33 of the lane a second at INTENSITY 0 and about 0.05 at 255 | Patch size: a few large patches at 0, small busy ones at 255 | With Slots, its own warm scheme (dark purple, orange, cream); with any other palette, that palette's colours (see Studio 7) |

## Good to know

- **128 is "still" for most effects, not "slow".** For Gradient, Rainbow, Wave, Pulse, Chase, Comet and Plasma, SPEED is a direction and a rate: the further from 128, the faster. 128 itself is exactly still. 127 runs at one 127th of full speed one way, and 129 at one 127th the other way. Solid is not one of these: its drift goes from none at 0 to a turn in about 8 s at 255, and at 128 (where new blocks start) it drifts a turn in about 17 s. For Twinkle, SPEED is how many LEDs light; for Fire it is how fast the flames change, and it is never zero. Source: `effect_params` in `multi_console/programs/studio/mapping.py`.
- **"Above 128" does not mean the same way on every effect.** Gradient, Rainbow and Plasma move toward the start of the lane above 128; Wave, Chase and Comet toward the end; Pulse outward. The effects scroll with opposite signs (`GradientEffect`, `RainbowEffect` add `speed * t` to the position, `LinearWaveEffect` subtracts it; `effects/index_effects.py`, `effects/spatial_effects.py`). To run a lane's pattern the other way, use REV on the SEGMENTS page ([Studio 11](11-segment-geometry.md)).
- **INTENSITY does nothing on Gradient** (`effect_params`, the `gradient` branch, does not read it).
- **INTENSITY sets the patch size on Plasma.** `effect_params` maps it to the plasma's `scale`, from 1.2 at 0 (a few large patches) to 8.0 at 255 (small, busy ones), and `PlasmaEffect._ensure_coords` in `effects/spatial_effects.py` multiplies by that scale. Source: `multi_console/programs/studio/mapping.py`, `effect_params` (the plasma branch); `effects/spatial_effects.py`, `PlasmaEffect._ensure_coords`.
- **Comet below 128 runs toward the start, with its tail behind.** `MeteorEffect.compute` in `effects/index_effects.py` keeps the tail behind the head in both directions.
- **Only Gradient, Plasma and Twinkle use the palette.** Rainbow, Wave, Pulse, Fire and Plasma use none of the block's colours ([Studio 7](07-palettes.md), [Studio 8](08-colours.md)). Plasma's own warm scheme is used with the Slots palette (`mapping.py`, `effect_params`, lines 156–166).
- **The animation runs from the clock, not the playhead.** Effects are computed from the seconds since Studio started (`ShowEngine.compute` in `engine.py` passes `now` to every effect), so an effect keeps moving while the show is stopped, and where a pattern sits at a given SPEED depends on how long Studio has been running. For the same reason, dragging SPEED makes the pattern (or, on Solid, the hue) jump about until you let go. The exception is a Gradient at exactly 128: it is drawn unshifted, with its first colour at the start of the lane whatever the clock says (`GradientEffect.compute` in `effects/index_effects.py`).
- **The last effect you tap is what a new block starts with.** A tap on empty track adds a block playing the last effect tapped in the editor (`Timeline` in `timeline.py` passes `ui.last_effect` to `add_block`); it is kept in the desk's settings, so it survives a restart (`StudioUI._save` in `ui.py`).
- **The effect, SPEED and INTENSITY belong to the block** and are saved with the show a moment after you lift your finger.
- **The power limit at brightness 200.** On a 300-LED strip at brightness 200 with a 5.6 A supply, the power limit dims some of these effects: Solid at full INTENSITY is held at about 66 %, Rainbow at about 74 %, Pulse for a moment at INTENSITY 0 (about 90 %), Twinkle at SPEED 255 (about 72 % at 30 frames a second), and Fire and Plasma at their brightest. Wave, Chase and Comet never reach the limit on that strip and supply. Source: `multi/driver/power_governor.py`, `govern_frame`.
- **Twinkle's colours follow the palette.** With Slots, every twinkle is the FX colour. With a named palette, each new twinkle takes one of that palette's colours at random, leaving out stops with every channel under 0.15 (`mapping.py`, `effect_params`, `palette_stops`; `effects/index_effects.py`, `SparkleEffect.compute`, lines 238–255). See [Studio 7](07-palettes.md).
- **Fire's far half burns hotter.** The heat is scaled up along the lane, from 0.35 at the start to 1 at the end (`effects/index_effects.py`, `FireEffect.compute`: `taper = 0.35 + 0.65 * u`).
- **Twinkle's rate is per second** (`SparkleEffect.compute` scales by the frame time), so it looks the same at any frame rate, including the 30 frames a second when idle and 60 under touch.
