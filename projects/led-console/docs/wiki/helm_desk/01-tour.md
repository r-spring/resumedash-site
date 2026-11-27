# Helm Desk 1: A tour of the helm

Starship Helm is a photographed starship bridge. Its levers, helm wheel, flight sticks, bat switches, patch jacks and dials drive your LED strip in real time. The thrust lever sets brightness and the helm wheel sets colour. The centre stick sets speed, and the right stick sets how many bands there are. Ten bat switches turn effects on and off, the patch jacks and glass domes pick colours, and the dials and gauges shape the light. The 40 glass conduits and the glowing capsule show the same light as the strip. This tour shows where these controls are and how the three-tap reset works.

## Videos

| Part | Video | Length | Captions | Script |
|---|---|---|---|---|
| 1: A tour of the helm | [01-tour.mp4](https://github.com/bottobot/ResumeDash/releases/download/led-console-v1.0/helm_desk-01-tour.mp4) | 1:20 | [srt](../../videos/helm_desk/01-tour.srt) | [md](../../videos/helm_desk/01-tour.md) |

## Steps
1. Drag the thrust lever down. The strip dims.
2. Tap the first left bat switch (`tog_l0`). The first third of the strip goes dark. Two jellyfish jars breathe with the light.
3. Tap the left jellyfish jar three times quickly. Every setting goes back to its default: full brightness, and all three thirds lit. Stop at three: a fourth quick tap in the same square opens the System menu.

Recap: levers set the light, dials shape it, three taps reset it.

## Reference
| Bridge area | Where | What it is for |
|---|---|---|
| Thrust lever | Upper left-centre | Master brightness (video 3) |
| Helm wheel | Upper centre | Hue, the colour circle (video 7) |
| Centre and right flight sticks | Centre; mid right | Wave speed and steer; band count and shift (videos 4 and 5) |
| Bat switches | Upper right row (six); mid-left row (three); one beside the upper patch board | Ten toggles: mains, motion, limiter, spectrum, mirror, pulse, the three strip thirds, wash |
| Patch jacks | Upper board (14 sockets); lower-left board (18 sockets) | Pick the start and end colours, and the sparkle and floor colours (videos 6 and 9) |
| Glass domes | Lower far right | Pick a two-colour pair (video 6) |
| Dials and gauges | Across the desk | 13 dials and two needle gauges shape the light |
| Forward viewport | Upper centre glass, x 500 to 1500, y 0 to 118 | Looks out into space and starts the lightspeed jump (video 11) |
| Glass conduits and capsule | 40 tubes around the frame; capsule at the lower right | Show the strip's colour (`theme.py` `_tint_conduits`) |
| Specimen jars and galaxy | Jars at the far left and far right; galaxy in the mid-left porthole | Jars breathe with brightness and stir on bursts and resets; the galaxy spins faster with drift |
| Left specimen jar (three taps) | Top-left 220 x 220 px corner | Resets all 37 desk parameters to their defaults (`main.py` `lights_code`). Stop at three: a fourth quick tap in the same square opens the System menu |
| `SETUP` and `CONSOLES` | Top right | `SETUP` opens LED SETUP (video 2); `CONSOLES` goes back to the console picker |

## Good to know
- In the videos, the LED STRIP band under the screen shows the real strip after power limiting and colour order. An amber `POWER LIMIT` label on that band means the strip is dimmed a little to protect the LEDs and the supply. The kiosk draws no such band (`theme.py` module docstring).
- Do not read brightness from the glass. The conduits and capsule show the colour of the strip before the power limit and colour order. In the videos the glass changes far less than the strip does (`theme.py` `_tint_conduits`, `host.py` `step_leds`).
- Nothing is drawn over the photograph except `SETUP` and `CONSOLES`, and, for 2 seconds after a flight-stick profile switch, the JOYSTICK banner (`theme.py` module docstring, `_draw_joy_label`).
- The reset taps may land anywhere in the top-left 220 x 220 px square, not only on the jar. Each tap must come within 1.5 s of the one before, and the whole code within 5 s (`multi/corner_code.py` `CORNER_PX`, `GAP_S`, `TOTAL_S`).
- A fourth quick tap in that square opens the System menu (exit code 43). The third tap has already reset the lights by then (`main.py` `handle_event`; `multi/handover.py` `SYSTEM_EXIT_CODE`).
- Changes save by themselves. `state.json` is written atomically half a second after the glass goes quiet, or at most 5.0 s after the first unsaved change (`host.py` `maybe_persist`, `main.py` `_quiet`).
