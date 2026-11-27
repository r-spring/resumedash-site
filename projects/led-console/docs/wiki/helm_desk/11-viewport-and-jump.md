# Helm Desk 11: Viewport and Lightspeed Jump

The forward starfield windows open onto deep space, and a five-second engine spin launches a lightspeed jump. While you look out, the LED strip takes a calm blue glow, or the jump's light, and your desk settings are kept as they are.

## Videos

| Part | Video | Length | Captions | Script |
|---|---|---|---|---|
| 11: Viewport and Lightspeed Jump | [11-viewport-and-jump.mp4](https://github.com/bottobot/ResumeDash/releases/download/led-console-v1.0/helm_desk-11-viewport-and-jump.mp4) | 1:29 | [srt](../../videos/helm_desk/11-viewport-and-jump.srt) | [md](../../videos/helm_desk/11-viewport-and-jump.md) |

## Steps
1. Tap the glass along the top of the screen (x 500 to 1500, y 0 to 118). You look out into space; the strip turns a calm blue glow.
2. Tap the glass to jump (above the bottom 96 px sill). The engine spins up for five seconds, and the strip glows amber. In the videos, an amber label says bright white light is dimmed a little to protect the LEDs.
3. Tap the glass during lightspeed. Lightspeed: white streaks race along the strip. A new spin starts.
4. Tap again during the spin. A tap during the spin is ignored: it carries on. The jump lasts about eleven seconds, then ends by itself, and the calm view returns by itself. While you look out, SETUP and CONSOLES are not shown.
5. Tap the bottom edge. Back at the desk, every setting as you left it.
6. Tap mains. Mains off: the strip is dark.
7. Tap the glass at the top. Looking out, the strip glows even with mains off.
8. Tap the bottom edge.
9. Tap mains.

Recap: look out for a calm glow, jump for a show; the desk stays set.

## Reference
| Zone or key | Where | Gesture | What happens |
|---|---|---|---|
| Forward glass (`LOOK`) | Top centre, x 500 to 1500, y 0 to 118 | Tap (or `V`) | A 1.15 s rise into the viewport, with window light; then the strip settles to a calm blue glow |
| Viewport glass | Above y 624 | Tap (or `J` or `E`) | A 5.0 s engine spin, a white frame, then the lightspeed jump; the streaks last about 11 s |
| Bottom sill (`DOWN_H`) | Bottom 96 px (y 624 to 720) | Tap (or `V`) | A 1.15 s camera descent back to the desk |

## Good to know
- Looking out does not change your saved desk. The glow is applied to the strip in memory, after the desk's effect, and the desk returns when the camera comes down (`viewer.py` `LampWash.apply`; `host.py` `step_leds`).
- Because the glow comes after the effect, the strip lights while you look out even with MAINS off or a third blanked (`host.py` `step_leds`).
- The viewport glow is a calm blue (the strip at 22 % of its level plus (46, 62, 150)). The jump's streaks are near-white stripes (236, 246, 255) on dark blue (28, 44, 120) that race along the strip (`viewer.py` `LampWash.__init__`, `apply`, `_band`).
- The jump's cut lands 9.05 s into the 20 s clip, so the streaks last about 11 s. The view then returns to the still viewport, not to the desk (`viewer.py` `STREAK_AT`, `JUMP_S`, `View.tick`).
- A tap on the glass during the spin is ignored; the sill still looks down (`theme.py` `_viewer_press`). SETUP and CONSOLES take no touch while you look out (`main.py` `_switch_event`; `theme.py` `handle_event`).
- During the jump, a USB flight stick steers the 2048 x 768 window by up to 64 px sideways and 24 px up or down, easing with a 0.35 s time constant (`viewer.py` `Steer`, `STEER_X`, `STEER_Y`, `STEER_TAU`).
