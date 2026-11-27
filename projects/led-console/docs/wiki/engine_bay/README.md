# Engine Bay

Engine Bay is a photographed engine panel that works as an LED controller. Every lever, switch, socket, dial and knob in the photo is a touch control, and together they drive one effect on the strip: a soft bright patch that runs along it, blending between two colours (or a rainbow), with white glints. The right-hand rail repeats the switches, sockets and zones as plain buttons, and the left column reads out whatever was touched last.

Source: `multi_console/programs/engine_bay/` (`main.py` the program and frame loop, `host.py` LED output and saving, `theme.py` the controls, `layers.py` the photo and its touch targets, `effect.py` the light, `frame.py` brightness and hue, `setup_screen.py` LED SETUP, `storage.py` the two files). The photo and its manifest live in `starships/engine-bay/` (installed under `assets/engine-bay/` on the Pi).

## Videos

Captioned how-to videos, one per topic. Each topic page stands on its own for someone who cannot play the video.

| Part | Topic | Video | Wiki page |
|---|---|---|---|
| 1 | A tour of the panel | [01-tour.mp4](https://github.com/bottobot/ResumeDash/releases/download/led-console-v1.0/engine_bay-01-tour.mp4) | [01-tour.md](01-tour.md) |
| 2a | First start and LED COUNT | [02a-first-start-led-count.mp4](https://github.com/bottobot/ResumeDash/releases/download/led-console-v1.0/engine_bay-02a-first-start-led-count.mp4) | [02-led-setup.md](02-led-setup.md) |
| 2b | SUPPLY | [02b-supply.mp4](https://github.com/bottobot/ResumeDash/releases/download/led-console-v1.0/engine_bay-02b-supply.mp4) | [02-led-setup.md](02-led-setup.md) |
| 2c | COLOR ORDER | [02c-color-order.mp4](https://github.com/bottobot/ResumeDash/releases/download/led-console-v1.0/engine_bay-02c-color-order.mp4) | [02-led-setup.md](02-led-setup.md) |
| 3a | The THRUST lever | [03a-thrust.mp4](https://github.com/bottobot/ResumeDash/releases/download/led-console-v1.0/engine_bay-03a-thrust.mp4) | [03-brightness.md](03-brightness.md) |
| 3b | MAINS and LIMITER | [03b-mains-limiter.mp4](https://github.com/bottobot/ResumeDash/releases/download/led-console-v1.0/engine_bay-03b-mains-limiter.mp4) | [03-brightness.md](03-brightness.md) |
| 4 | The stick, MOTION and REVERSE | [04-stick-motion-reverse.mp4](https://github.com/bottobot/ResumeDash/releases/download/led-console-v1.0/engine_bay-04-stick-motion-reverse.mp4) | [04-stick-motion-reverse.md](04-stick-motion-reverse.md) |
| 5a | The colour sockets | [05a-colour-sockets.mp4](https://github.com/bottobot/ResumeDash/releases/download/led-console-v1.0/engine_bay-05a-colour-sockets.mp4) | [05-colour.md](05-colour.md) |
| 5b | The hue wheel and SPECTRUM | [05b-hue-wheel-spectrum.mp4](https://github.com/bottobot/ResumeDash/releases/download/led-console-v1.0/engine_bay-05b-hue-wheel-spectrum.mp4) | [05-colour.md](05-colour.md) |
| 6a | SATURATION and WIDTH | [06a-saturation-width.mp4](https://github.com/bottobot/ResumeDash/releases/download/led-console-v1.0/engine_bay-06a-saturation-width.mp4) | [06-knobs.md](06-knobs.md) |
| 6b | BLOOM and SPARKLE | [06b-bloom-sparkle.mp4](https://github.com/bottobot/ResumeDash/releases/download/led-console-v1.0/engine_bay-06b-bloom-sparkle.mp4) | [06-knobs.md](06-knobs.md) |
| 7 | The two dials | [07-dials.mp4](https://github.com/bottobot/ResumeDash/releases/download/led-console-v1.0/engine_bay-07-dials.mp4) | [07-dials.md](07-dials.md) |
| 8 | The strip zones | [08-zones.mp4](https://github.com/bottobot/ResumeDash/releases/download/led-console-v1.0/engine_bay-08-zones.mp4) | [08-zones.md](08-zones.md) |

Lengths are on each topic page.

## Inventory

Everything below is read from the source; file and function are given so it can be checked.

### Screens

| Screen | When | What is on it |
|---|---|---|
| **The panel** (wide layout) | Always, on the 1920 x 720 kiosk (`theme.py` `EngineBayUI.__init__`: wide when the screen is at least 2.4 times as wide as tall and 700 high, and its side columns are at least 248 px wide, `side >= SWITCH_W + 16`) | Left column: ENGINE BAY title, the readout of the last control touched (name, value, hint), output mode, LED count, Master level, a status line, and the PANEL / PATCH / ZONES / SETUP buttons. Centre: the 960 x 720 photo. Right: CONSOLES, then the rail (POWER AND MOTION, NEAR PIGMENT, FAR PIGMENT, STRIP ZONES, Direction) and COMPUTED STRIP |
| **PATCH view** | Tap PATCH | The photo zoomed onto the colour sockets (`theme.py` `_layout`, box 76,38,24,16 % of the photo). The four switches' bottoms at the top edge still work. The stick's knob, at the left edge, is a blur and takes no touch in PATCH: go back to PANEL to use the stick |
| **ZONES view** | Tap ZONES | The photo zoomed onto the 16 zone switches (box 10,81,35,19 %) |
| **LED SETUP** | First start (no `settings.json`), or tap SETUP | A panel over the dimmed screen: LED COUNT, SUPPLY, COLOR ORDER, CANCEL, SAVE (`setup_screen.py`) |
| Narrow layout | Any screen narrower than 2.4:1 (not the kiosk) | The photo above a row of PANEL / PATCH / ZONES / SETUP buttons and one status line; no rail, no left column (`theme.py` `render`) |

### Controls on the photo (42 touch targets, `theme.py` `_control_table`, hit areas in `starships/engine-bay/layers/manifest.json`)

| Control (screen name) | Gesture | What it changes | Range, default | Source |
|---|---|---|---|---|
| THRUST lever (Brightness) | Drag: down dims, up brightens (311 photo pixels is the whole travel). Still tap above photo y 259.2 (of 720): +1/23; below it: -1/23, wherever the handle is drawn | `panel_pull`, and from it the master level: (1 - pull) x 255, x 0.35 with LIMITER | 0 to 100 % requested; first start 59 % (level 150) | `_move`, `_release`, `_brightness` |
| Hue wheel (Hue) | Drag round: turns all colours. Still tap under 0.25 s: +15 degrees. Fling: coasts on (time constant 0.35 s, up to 900 degrees/s). A finger on a coasting wheel stops it | `hue` = 18 + wheel turn, wrapped to -180..180 | Starts at 18 degrees | `_move`, `_release`, `_nudge_wheel`, `_advance` |
| Stick (Speed and steering) | Hold up / down: speed rises / falls at up to 1.76 a second. Hold right / left: position moves at up to 0.6 a second. Flick (under 0.18 s and 12 px, or fast): one step (speed 0.31, position 0.12) | `speed` 0.1..4 (default 2.245), `steer` -1..1 (default -0.35) | Springs back to centre on release | `stick_hold`, `_advance`, `_release`, `_stick_step` |
| MAINS (switch 1) | Tap toggles. Vertical flick of 10 px or more sets it: down off, up on; a flick the way it already points does nothing | Output on or off. Off submits black at once | On | `_activate`, `host._on_brightness_change` |
| MOTION (switch 2) | As MAINS | Running or Held (the light, the colour drift and the glints freeze) | Running | `_activate`, `effect.compute` |
| LIMITER (switch 3) | As MAINS | Full or Dim: the master level x 0.35 | Full | `_activate`, `_brightness` |
| SPECTRUM (switch 4) | As MAINS | Gradient (the two colours) or Rainbow | Gradient | `effect.compute` |
| NEAR sockets 1-6 (top row) | Tap | The first colour: violet, blue, aqua, yellow, orange, pink | Violet (`#c45cff`) | `_activate`, `NEAR` |
| FAR sockets 1-6 (bottom row) | Tap | The second colour: cream, green, red, lavender, sky blue, peach | Sky blue (`#8fd4ff`) | `_activate`, `FAR` |
| Zone switches 1-16 | Tap toggles | One sixteenth of the strip on or off (zone k is the LEDs i with i x 16 / count = k) | All on | `_activate`, `effect.compute` |
| SATURATION knob (k0) | Tap: -0.1; a tap whose result would be below 0.15 goes to 1.0 instead, so it jumps from any value under 0.25. Hold 0.4 s: sweeps down at 0.5 a second, bouncing at 0 and 1 | Colourfulness of both colours | 0..1, default 0.92 | `_step_knob`, `_advance` |
| WIDTH knob (k1) | Tap: +0.1, above 1 wraps to 0.15. Hold: sweeps up | Length of the bright patch; with SPECTRUM, how many rainbows (0.4 + 2.6 x width) | 0..1, default 0.38 | as above, `effect.compute` |
| BLOOM knob (k2) | As WIDTH | The whole level of the light (a hold can reach 0; a tap never does) | 0..1, default 0.9 | as above |
| SPARKLE knob (k3) | As WIDTH | White glints: how often and how bright | 0..1, default 0.18 | as above |
| OPACITY dial (g1) | Drag the needle round (after 6 px). Tap: +0.15, from above 0.92 back to 0.35 | The effect layer's level; 0 skips it (dark, "Layer muted") | 0..1, default 1 | `_gauge_from_point`, `_step_gauge`, `frame.compute` |
| HUE DRIFT dial (g2) | As OPACITY. Tap: +0.15, from above 0.9 back to 0 | Colours wander round the colour circle, 0.11 x drift turns a second (9 s a turn at full) | 0..1, default 0 | as above, `effect.compute` |
| REVERSE button (trim) | Press sinks it, release toggles | Direction the light runs: Forward (toward the last LED) or Reverse | Forward | `_grab`, `_release`, `_activate` |

### Other controls

| Control | Where | What it does | Source |
|---|---|---|---|
| Rail buttons | Right column | Mains / Motion / Limiter / Spectrum, the 12 colour swatches, zones 1-16, Direction: the same as the photo control (a tap, on release, only if the finger did not move more than 6 px) | `theme.py` `handle_event` |
| PANEL / PATCH / ZONES | Left column, bottom | Change the view (zoom); nothing else changes | `handle_event`, `_layout` |
| SETUP | Left column, bottom | Opens LED SETUP | `host.open_led_setup` |
| LED COUNT -100 -10 -1 +1 +10 +100 | LED SETUP | 1 to 2709 (default 565) | `setup_screen._press`, `multi/driver/config.py` |
| SUPPLY -1000 -500 -100 +100 +500 +1000 | LED SETUP | 500 to 8000 mA (default 5600) | as above |
| COLOR ORDER GRB RGB BGR BRG GBR RBG | LED SETUP | The order the colours are sent in (default GRB) | as above |
| SAVE / CANCEL | LED SETUP | SAVE writes `settings.json`, restarts the LED output with the new values and closes. CANCEL closes and forgets the changes. Keys act on release. Enter on a keyboard also saves | `host.setup_event`, `apply_settings` |
| CONSOLES | Top right | Leaves Engine Bay for the console picker (exit code 42), on release inside the button | `main.py` `_switch_event` |
| Corner code | Four quick taps in the top-left 220 px square (within 1.5 s of each other, 5 s in all) | Opens the system menu (exit code 43) | `multi/corner_code.py`, `main.py` `handle_event` |
| Keyboard (not on the kiosk) | Tab / Shift-Tab select a control (a gold ring shows it), arrows adjust it, Space or Enter activates it, Escape quits | `theme.py` `handle_event`, `_key_adjust` |
| Remote control | `MULTI_REMOTE=1` | A socket for the web remote with set / tap / stick.step / power.off actions | `control.py` |

### Screen readouts

- Left column (`theme.py` `_dashboard`): the last control's name, value and hint ("59% requested", "4.00 speed / -0.35 position", "108 degrees", "On"); SIMULATION / SPI OUTPUT / OUTPUT UNAVAILABLE or LED SETUP NEEDED; the LED count; Master level; and one of: "Strip stays dark until Setup is saved.", "Mains off. Set thrust, then enable.", "Mains off: thrust is at zero. Raise it first." (this one replaces "Mains off. Set thrust, then enable." while MAINS is off and THRUST is at the bottom), "Layer muted. Turn up the opacity dial."; and the fixed lines "Tab selects. Arrows adjust." and "Enter activates a switch or socket."
- The two glass tubes in the photo and COMPUTED STRIP show the frame Engine Bay computes (48 samples), before the power limit and the colour order.

### Limits and refusals

- The strip gets black until LED SETUP has been saved once (`host.step_leds`), though the screen shows the light.
- The power governor keeps the strip under 94 % of SUPPLY and each LED under 50 mA, dimming the whole strip evenly (`multi/driver/power_governor.py` `govern_frame`). With the default 565 LEDs and 5.6 A it is already holding the strip back at the first-start brightness.
- Pulling THRUST to the bottom turns MAINS off; moving it up again does not turn MAINS back on. MAINS with THRUST at the bottom stays off (`_activate`, `host._on_brightness_change`).
- While MAINS is off, the lever still moves and sets the level MAINS will turn on at.
- While SPECTRUM is on, the sockets change nothing on the strip (they are remembered).
- SPEED never reaches 0 (0.1 is slowest); use MOTION to stop.
- One finger per control: a second finger on a control already held is ignored (`handle_event`).
- LED SETUP is modal: nothing else on the panel responds while it is open; CONSOLES still does, and so does the corner code (four quick taps in the top left; `main.py` `handle_event`).

### What is saved

Everything, by itself, a moment after the finger leaves the glass (0.5 s quiet; at most 5 s after a change), to `state.json` in the console's own folder: every effect setting, the lever, LIMITER, opacity, the master level and MAINS (`host.maybe_persist`, `storage.py`). LED SETUP writes `settings.json` on SAVE. Both are written atomically (a power cut leaves the old file or the new one). Not saved: the view, the effect's running position, the wheel's whole turns.
