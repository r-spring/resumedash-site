# Drawn Light 12: The MIX tab

| Part | Video | Length |
|---|---|---|
| 12a EFFECT, LEVEL and BLEND | [12a-effect-blend.mp4](https://github.com/bottobot/ResumeDash/releases/download/led-console-v1.0/drawn_light-12a-effect-blend.mp4) · [captions](../../videos/drawn_light/12a-effect-blend.srt) · [script](../../videos/drawn_light/12a-effect-blend.md) | 1:43 |
| 12b GRID and BRIGHTNESS | [12b-grid-brightness.mp4](https://github.com/bottobot/ResumeDash/releases/download/led-console-v1.0/drawn_light-12b-grid-brightness.mp4) · [captions](../../videos/drawn_light/12b-grid-brightness.srt) · [script](../../videos/drawn_light/12b-grid-brightness.md) | 1:24 |

The MIX tab sets things for the whole strip, not per segment: a colour effect running under every drawing, how strong it is and how it meets the drawing, how fine the canvas grid is, and how bright the real strip is.

## Steps

### 12a EFFECT, LEVEL and BLEND
(The strip starts with one amber block at the right edge, crossing the strip once.)
1. Tap MIX. The drawing is one amber block. The rest of the light is the effect.
2. Tap PLASMA: soft blobs of colour that drift and swirl. WAVE, the default, is a rainbow laid across the canvas, slowly shifting colour.
3. Tap OFF: only the drawing lights the strip. LEVEL and BLEND grey out.
4. Tap WAVE.
5. Drag LEVEL to the right end: it stops at 60 %, so the effect never drowns the drawing. The amber label means that much light is dimmed to protect the power supply.
6. Drag LEVEL to 0: the effect is still on, but it sends no light.
7. Drag LEVEL back to the right end: it stops at 60 %. Use a low LEVEL for a hint of colour, a high one to fill the room.
8. BLEND decides what happens where the drawing and the effect meet. OVER (the default): under a drawing the effect dims out, so amber stays pure. Tap ADD: the two add up, and the amber turns pale and bright.
9. Tap SCREEN: a softer ADD, and more of the amber shows through.

Recap: EFFECT picks the colour underneath, LEVEL how strong, BLEND how it meets the drawing. Use OVER to keep drawn colours pure, ADD or SCREEN for a glow.

### 12b GRID and BRIGHTNESS
(The strip starts with one amber ring of squares round the centre.)
1. Tap MIX. There are four sizes. The picture is a ring of amber squares.
2. Tap 32 x 16: fewer, bigger squares. The ring is kept, in coarser steps. Each square is 45 px. The line under GRID gives the average LEDs per square.
3. Tap the strip once: one big square lights a long stretch of LEDs.
4. Tap 60 x 30: more, smaller squares, 24 px, with fewer LEDs in each.
5. Tap the strip again: a small square lights fewer LEDs, for finer detail on the strip.
6. Tap 40 x 20. BRIGHTNESS sets how bright the real strip is: 60 % to start.
7. Drag BRIGHTNESS to 5 %: the strip is very dim. The screen does not change.
8. Drag BRIGHTNESS to 100 %: the strip draws more current. The label stays white, because the strip is still under the supply.

Recap: GRID sets the size of a square; BRIGHTNESS sets how bright the strip is. Use a fine grid for detail, a coarse one for bold blocks of light. Turn BRIGHTNESS down for a dark room. Only the real strip changes.

## Reference

| Control | Values | Default | Notes |
|---|---|---|---|
| EFFECT UNDERNEATH | Off, Wave, Plasma | Wave (`engine.py` `DEFAULT_MIX`) | Wave: hue across the canvas, a full colour cycle about every 8.3 s. Plasma: three moving sine patterns (`dl_math.py` `effect`) |
| LEVEL | 0 to 60 % in 5 % steps; `max 60%` (`LEVEL_MAX`) | 30 % | Disabled while Off |
| BLEND | Over, Add, Screen | Over | Notes: `Effect dims under strokes.`, `Light adds up; overlaps clip.`, `Like Add, but clips gently.` Disabled while Off |
| GRID | 32 x 16, 40 x 20, 48 x 24, 60 x 30 (`dl_math.py` `GRID_SIZES`) | 40 x 20 | Line under it: square size in px and mm, and LEDs/cell: the average over the cells the strip passes through (`ui.py` `_grid_info_line`) |
| BRIGHTNESS | 5 to 100 % in 1 % steps | 60 % (`setup_screen.py` `DEFAULT_BRIGHTNESS`) | The real strip only |

Blend formulas (`dl_math.py` `blend`, d the drawing, e the effect, L the level): Over d + e·L·(1 − min(1, 1.5·max(d))); Add min(1, d + e·L); Screen 1 − (1 − d)(1 − e·L).

## Good to know
- One effect, level and blend for the whole strip; free LEDs stay dark even under the effect (`engine.py` `Engine.frame`, `dl_math.blend` mask).
- GRID changes keep everything: strokes, roads and sources are stored in canvas positions; pictures and frames are resampled (`Engine.set_grid`). Brush sizes stay the same physical size at every grid.
- BRIGHTNESS is written to settings.json with the next quiet save, once LED settings exist. Before that, SETUP's SAVE carries it (`host.py` `set_brightness`, `save`).
- With BRUSH S a tap paints one square, because the brush radius is round(0 × K) = 0 (`engine.py` `_paint`).
- The canvas dots ignore BRIGHTNESS and the power limit.
