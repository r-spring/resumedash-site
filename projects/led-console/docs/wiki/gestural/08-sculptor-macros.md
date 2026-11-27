# Gestural 8: Speed, reverse, phase and trails in Sculptor

Video: [08-sculptor-macros.mp4](https://github.com/bottobot/ResumeDash/releases/download/led-console-v1.0/gestural-08-sculptor-macros.mp4) (1:38) · [captions](../../videos/gestural/08-sculptor-macros.srt) · [script](../../videos/gestural/08-sculptor-macros.md)

The macro panel on the right of **2 SCULPTOR** changes how Track 1 travels along its curve: its speed, its direction, its phase, and its wake (the trail the light leaves behind). It moves no node. In this example Tracks 2 to 4 are muted, so only Track 1 lights the strip.

## Steps
1. Tap `2x`. Twice as fast: two sweeps in each 4-second lap. The curve is unchanged. Only the 2x button is lit; the others keep their labels.
2. Tap `Reverse`. The light runs the same path backwards: right to left.
3. Tap `Reverse` again.
4. Tap `1x`. Forward again at 1x: the button reads `1x (Act)`. `PHASE SHIFT` starts the loop later or earlier: 90° is a quarter loop. At 0° the bead on the curve stays level with the timeline below.
5. Tap `> 45` twice. +90°: the bead jumps a quarter loop ahead of the timeline. Use it to start one loop later than the others, without redrawing it.
6. Tap `4x`. Fast now. The light leaves a fading wake behind it: TRAIL ECHO.
7. Tap `ON` to switch the wake off. Wake off: only the light itself, much shorter on the strip.
8. Tap `OFF` to switch it back on.
9. Drag `Decay Tail` all the way right. A slower fade: the wake now stretches much further behind.

Recap: speed and Reverse change travel, PHASE SHIFT changes timing, and Decay Tail sets the wake.

## Reference
| Control | Where | What it does | Range | Default |
|---|---|---|---|---|
| `0.5x`, `1x`, `2x`, `4x` (LOOP SPEED) | Macro panel, top | Sets how fast Track 1 travels (`track.speed`). The lit button stands out; when 1x is lit it reads `1x (Act)`. | 0.5, 1, 2 or 4 | 1x |
| `Reverse` | Macro panel, below LOOP SPEED | Runs Track 1 backwards. The speed becomes negative (`_update_track_engine_parameters`). | On / off | Off |
| `PHASE SHIFT` knob, with `< 45` and `> 45` | Macro panel | Moves where the loop starts. The knob reads 0 to 360°; the two buttons move it 45° each. It is stored as a fraction of the loop in `track.phase_shift` (90° is a quarter loop). | 0 to 360° | Track 1's own value (0° in Cosmic Nebula) |
| `Spline Smoothing Jitter Filter` | Slider | The strength of the Smooth tool and of `Apply Macro Modifiers`. Stored in `track.smoothing`. | 0 to 100 % | Track 1's own value (70 % in Cosmic Nebula) |
| `TRAIL ECHO DIFFUSION`, `ON` / `OFF` | Macro panel, under the Decay Tail label | `ON` keeps the wake. `OFF` sets the track's decay to 0, so no wake is left behind (`_toggle_decay_echo`). | On / off | On |
| `Decay Tail` | Slider | How long the wake lasts, written to `track.decay_tail` (`_on_decay_change`). | 0.50 to 0.99 | Track 1's own value (0.88 in Cosmic Nebula) |
| `Apply Macro Modifiers` | Macro panel, bottom | Runs one Smooth pass over the curve, if the smoothing is above 5 %, then rebuilds the spline (`_apply_macro_modifiers`). | — | — |

## Good to know
- The settings are on the track itself, so they carry over when you switch tabs, and they are saved with the session (`ui/spline_sculptor.py` `_update_track_engine_parameters`).
- Speed and Reverse combine: the track's speed is the multiplier, negated while Reverse is on (`_update_track_engine_parameters`).
- Trail OFF means no wake at all. The track's decay is stored as 0, so the light is much shorter on the strip (`_toggle_decay_echo`, `engine/track.py` `render`).
- The wake fades once per frame on this tab too. Track 1 is rendered once a frame, and the Sculptor preview copies that render (`ui/spline_sculptor.py` `shared_render`, `update`).
- The Cockpit's DECAY TAIL and SMOOTHING knobs set these two values on all four tracks (page 11) (`ui/cockpit_looper.py` `_set_track_macro`).
