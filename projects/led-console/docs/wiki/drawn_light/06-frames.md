# Drawn Light 6: Frames

| Part | Video | Length |
|---|---|---|
| 6a Painting | [06a-frames-paint.mp4](https://github.com/bottobot/ResumeDash/releases/download/led-console-v1.0/drawn_light-06a-frames-paint.mp4) · [captions](../../videos/drawn_light/06a-frames-paint.srt) · [script](../../videos/drawn_light/06a-frames-paint.md) | 1:25 |
| 6b Playing | [06b-frames-play.mp4](https://github.com/bottobot/ResumeDash/releases/download/led-console-v1.0/drawn_light-06b-frames-play.mp4) · [captions](../../videos/drawn_light/06b-frames-play.srt) · [script](../../videos/drawn_light/06b-frames-play.md) | 1:44 |

FRAMES is a flip book: six pictures, painted cell by cell, shown one after another at six frames a second. Paint each frame a step further and the light moves when it plays.

## Steps

### 6a Painting
(To follow 6a, start with a single empty segment covering the whole strip, in LOOP.)
1. Tap MORE: FRAMES appears on the rail. The button below it now reads LESS.
2. Tap FRAMES. Six frames, all empty, are playing. The cyan edge marks the frame showing now.
3. Tap frame 1: playing stops, and a message says why: `Frames paused to paint. Tap Play frames to play them.` The amber edge marks the frame you paint.
4. Paint along the strip. Painted cells light the LEDs under them, and they stay lit. This mode paints whole grid cells, with no glow. When the label turns amber, the strip is dimmed to protect the power supply.
5. Tap frame 2: it is empty, and frame 1 shows as faint outlines (the onion skin).
6. Tap ICE.
7. Paint further along: frame 2 lights the next stretch, in ice.
8. Paint again, starting on an ice cell. Starting on a cell of the selected colour erases instead, for the whole stroke.
9. Tap PLAY FRAMES. Frames 1 and 2 take turns: the light jumps along the strip. Frames 3 to 6 are empty, so the strip goes dark between.

Recap: pick a frame, paint it, then play; each frame a step further moves the light.

### 6b Playing
(To follow 6b: one segment in FRAMES whose six frames each light the next stretch of the strip in amber, so the light steps along the strip, with the MIX effect off.)
1. Tap PAUSE FRAMES: paused, the strip holds still on the frame picked to paint, frame 1, not the one that was playing. `1 / 6` names that frame.
2. Tap frame 4: frame 4 is on the strip. Tap any frame to see or paint it.
3. Tap CLEAR SEGMENT 1. The first tap only asks.
4. Tap it again within 3 s. In FRAMES, CLEAR wipes only the frame picked: frame 4.
5. Tap PLAY FRAMES. The other five still play. Frame 4 is now a gap.
6. Drag SPEED to 2: twice as fast, twelve frames a second.
7. Drag SPEED to 0.25: a quarter speed, one frame every two thirds of a second.
8. Drag SPEED back to 1.
9. Tap MIRROR: refused, and MIRROR stays OFF. The message is `Mirror works with Loop, Path and Ripples.`
10. Tap SCAN: refused too, with `Scan works with Loop, Path and Ripples.` In FRAMES both stay dimmed.
11. Tap LOOP: out of FRAMES, the flip book leaves the strip.
12. Tap FRAMES: the frames were kept, and the flip book plays again.

Recap: PLAY and PAUSE FRAMES, tap a frame to pick it, SPEED sets the pace. Use FRAMES for blinking signs and step-by-step animation.

## Reference

| Control | What it does | Values |
|---|---|---|
| MORE / LESS | Show or hide FRAMES on the rail. Not shown while the segment is in Frames (`ui.py` `_layout_rail`) | |
| Thumbnails 1 to 6 | Pick the frame to paint and see. The tap that stops playing shows `Frames paused to paint. Tap Play frames to play them.` (`ui.py` `FRAMES_PAUSED`, `_press`, `_fire` 'thumb') | The `n / 6` above them names the frame picked to paint (`fsel`), which can differ from the frame playing (`ui.py` `_layout_draw`) |
| Play frames / Pause frames | Start or stop the flip book | 6 frames a second × SPEED (`FRAME_FPS`) |
| BRUSH | Paint size, in whole cells: at 40 x 20, S paints one cell, M a disc of radius 1, L radius 2 (radius = 0, 1, 2 × grid width / 40, rounded; `engine.py` `_paint`) | |
| COLOUR | Paint colour | 6 (`dl_math.py` `PALETTE_NAMES`) |
| CLEAR SEGMENT | Empties the frame being painted only. Acts on a second tap within 3 s; the message names `frame N` (`ui.py` `_fire` 'clear') | |

## Good to know
- Any touch on the canvas in Frames pauses the flip book, and the tap that stops it shows `Frames paused to paint. Tap Play frames to play them.` (`engine.py` `touch_down` sets `fplay = False`; `ui.py` `FRAMES_PAUSED`, `_press`, `_fire` 'thumb').
- Paint or erase is decided by the first cell a stroke starts on (`touch_down`).
- The onion skin shows the previous frame (frame 6 before frame 1) only while paused (`Engine.overlay`).
- MIRROR and SCAN are refused in Frames and show dimmed on the rail (`set_toggle`). A segment that had them on keeps them for when it leaves Frames.
- FADE is not used in Frames: cells are on or off.
- Frames survive a mode change and a GRID change (resampled to the new grid, `resample_nearest`; `Engine.set_grid`).
- The strip shows the frame picked to paint while paused, not the one that was playing (`engine.py` `Segment.shown_frame`).
