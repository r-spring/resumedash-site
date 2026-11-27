# Drawn Light 7: The DRAW tab

| Part | Video | Length |
|---|---|---|
| 7a COLOUR and BRUSH | [07a-colour-brush.mp4](https://github.com/bottobot/ResumeDash/releases/download/led-console-v1.0/drawn_light-07a-colour-brush.mp4) · [captions](../../videos/drawn_light/07a-colour-brush.srt) · [script](../../videos/drawn_light/07a-colour-brush.md) | 1:24 |
| 7b FADE and SPEED | [07b-fade-speed.mp4](https://github.com/bottobot/ResumeDash/releases/download/led-console-v1.0/drawn_light-07b-fade-speed.mp4) · [captions](../../videos/drawn_light/07b-fade-speed.srt) · [script](../../videos/drawn_light/07b-fade-speed.md) | 1:11 |

The DRAW tab holds the selected segment's drawing settings: the colour and width of what you draw next, how long light lingers, and how fast the segment plays. Every segment has its own.

## Steps

### 7a COLOUR and BRUSH
(To follow 7a, start with a single empty segment covering the whole strip, in LOOP, with the MIX effect off.)
1. Tap LIME: its name shows above the swatches.
2. Draw along the strip: a lime stroke.
3. Tap VIOLET: nothing drawn changes, because COLOUR is for the next stroke.
4. Draw a second stroke: violet. Each stroke keeps its own colour. BRUSH is the width of the stroke.
5. Tap CLEAR SEGMENT 1. The first tap only asks.
6. Tap it again within 3 s.
7. Tap WHITE.
8. Tap L.
9. Draw one stroke that crosses the strip three times, square to it. L: each crossing lights a wide stretch of LEDs.
10. Tap S.
11. Draw across the strip again. S: a fine line, and only a few LEDs light at each crossing. Each stroke keeps the brush it was drawn with.

Recap: COLOUR and BRUSH are for the next stroke; drawn strokes keep theirs. Use L for broad washes of light, S for fine detail.

### 7b FADE and SPEED
(To follow 7b, start with a single empty segment covering the whole strip, in LOOP, with the MIX effect off.)
1. Draw along the strip. FADE is MED: a short glowing tail follows the stroke.
2. Tap LONG: the tail stretches far behind, and fades slowly.
3. Tap SHORT: a much shorter tail. Use LONG for soft, dreamy light, SHORT for crisp movement.
4. Tap MED.
5. Drag SPEED to 2: 2.00x, so the stroke replays twice as fast.
6. Drag SPEED to 0.25: 0.25x, slow motion, a quarter of the speed. Use a slow SPEED for calm light, a fast one for energy.

Recap: FADE is how long light lingers; SPEED is how fast the segment plays.

## Reference

| Control | Values | Default | Affects |
|---|---|---|---|
| COLOUR | Amber, Rose, Ice, Lime, Violet, White (`dl_math.py` `PALETTE_NAMES`) | Amber | The next Loop stroke, Path road, Ripples source, or Frames paint |
| BRUSH | S, M, L: radius 1, 1.6, 2.6 reference cells (`dl_math.py` `BRUSH`) | M | The next Loop stroke; every Path comet of the segment at once; Frames paint size. Not Ripples |
| FADE (not in Frames) | Short, Med, Long: × 0.45, 1, 2.2 (`dl_math.py` `FADE`) | Med | Loop and Path tails, how far Ripples rings reach, how long Scan holds and its beam's trail. Loop's time constant is 1.1 s × FADE, so SHORT is 0.5 s against 1.1 s at MED (`engine.py` `TAU_LOOP`) |
| SPEED | 0.25x to 2.00x in 0.05 steps (`ui.py` `SPEED_RANGE`; `engine.py` `SPEED_MIN`, `SPEED_MAX`) | 1.00x | The segment's clock: Loop replays, comets, rings, the frame rate, Mirror rotation, the Scan beam |

## Good to know
- Settings belong to the selected segment (`engine.py` `Engine.set_param`). Select another segment on the STRIP tab to set its own.
- A Loop stroke's timing is recorded scaled by SPEED at the time (`touch_move`), so it replays as drawn; moving SPEED later changes its replay speed.
- With MIRROR on, a SYMMETRY row appears under SPEED; with SCAN on, a BEAM row. See the MIRROR and SCAN pages.
- The Frames thumbnails and Play frames replace FADE while the segment is in Frames. See the Frames page.
