# Starship Helm (`helm_desk`)

Starship Helm is a living, photographed starship bridge that drives an addressable LED strip. The levers, helm wheel, flight sticks, bat switches, brass dials, needle gauges, glass domes, key switch and patch jacks on the bridge are touch controls; the far-left flight stick only copies the right-hand stick. Forty glass conduits around the frame and a glowing capsule at the lower right show the strip's colours on the bridge. Two jellyfish specimen jars breathe and stir in time with the desk, a miniature galaxy spins in the left porthole, and tapping the forward starfield windows raises your gaze into deep space and starts a five-second engine spin into lightspeed. A USB flight stick (for example the Logitech Extreme 3D Pro) can fly the bridge alongside touch across three switchable profiles.

Source: `multi_console/programs/helm_desk/` (`main.py` the program, corner codes and frame loop, `host.py` LED output, `LED SETUP` and saving, `theme.py` touch controls, motion springs and conduit glows, `layers.py` the 1920 x 720 plate and animated layer set, `effect.py` the vectorized 37-parameter LED engine, `viewer.py`, `engine_spin.py`, `engine_frames.py` and `film.py` the viewport rise, heart-chamber spin and hyperspace clip, `joystick.py`, `joy_profiles.py` and `fx.py` the USB flight stick and LED overlays, `setup_screen.py` `LED SETUP`, `storage.py` `settings.json` and `state.json`). Bridge layers, clips and manifest live in `starships/helm/` (installed as `assets/helm` on the Pi).

## Videos

Captioned how-to videos, one or more per topic (topic 12 has three parts), recorded directly from the real program (see [how they are made](../demo-videos/authoring-guide.md)). Every topic page stands on its own for anyone reading without video.

| Part | Topic | Video | Length | Wiki page |
|---|---|---|---|---|
| 1 | A tour of the helm | [01-tour.mp4](https://github.com/bottobot/ResumeDash/releases/download/led-console-v1.0/helm_desk-01-tour.mp4) | 1:20 | [01-tour.md](01-tour.md) |
| 2a | First start and LED COUNT | [02a-first-start-led-count.mp4](https://github.com/bottobot/ResumeDash/releases/download/led-console-v1.0/helm_desk-02a-first-start-led-count.mp4) | 1:25 | [02-led-setup.md](02-led-setup.md) |
| 2b | SUPPLY | [02b-supply.mp4](https://github.com/bottobot/ResumeDash/releases/download/led-console-v1.0/helm_desk-02b-supply.mp4) | 1:20 | [02-led-setup.md](02-led-setup.md) |
| 2c | COLOR ORDER | [02c-color-order.mp4](https://github.com/bottobot/ResumeDash/releases/download/led-console-v1.0/helm_desk-02c-color-order.mp4) | 0:53 | [02-led-setup.md](02-led-setup.md) |
| 3 | Brightness, Mains and Limiter | [03-power-and-brightness.mp4](https://github.com/bottobot/ResumeDash/releases/download/led-console-v1.0/helm_desk-03-power-and-brightness.mp4) | 1:49 | [03-power-and-brightness.md](03-power-and-brightness.md) |
| 4 | Speed, Steer, Reverse and Motion | [04-speed-and-direction.mp4](https://github.com/bottobot/ResumeDash/releases/download/led-console-v1.0/helm_desk-04-speed-and-direction.mp4) | 1:23 | [04-speed-and-direction.md](04-speed-and-direction.md) |
| 5 | Bands, Width, Softness and Mirror | [05-bands-and-symmetry.mp4](https://github.com/bottobot/ResumeDash/releases/download/led-console-v1.0/helm_desk-05-bands-and-symmetry.mp4) | 2:33 | [05-bands-and-symmetry.md](05-bands-and-symmetry.md) |
| 6 | Palettes, Jacks, Saturation and Wash | [06-palettes-and-jacks.mp4](https://github.com/bottobot/ResumeDash/releases/download/led-console-v1.0/helm_desk-06-palettes-and-jacks.mp4) | 1:49 | [06-palettes-and-jacks.md](06-palettes-and-jacks.md) |
| 7 | Helm Wheel, Spread, Drift and Rainbow | [07-hue-and-rainbow.mp4](https://github.com/bottobot/ResumeDash/releases/download/led-console-v1.0/helm_desk-07-hue-and-rainbow.mp4) | 1:37 | [07-hue-and-rainbow.md](07-hue-and-rainbow.md) |
| 8 | Key Switch and Comet Chase | [08-chase-comets.mp4](https://github.com/bottobot/ResumeDash/releases/download/led-console-v1.0/helm_desk-08-chase-comets.mp4) | 1:31 | [08-chase-comets.md](08-chase-comets.md) |
| 9 | Sparkles, Gem Burst and Floor | [09-sparkles-and-floor.mp4](https://github.com/bottobot/ResumeDash/releases/download/led-console-v1.0/helm_desk-09-sparkles-and-floor.mp4) | 1:48 | [09-sparkles-and-floor.md](09-sparkles-and-floor.md) |
| 10 | Pulse, Jellyfish, Thirds and Reset | [10-pulse-thirds-and-life.mp4](https://github.com/bottobot/ResumeDash/releases/download/led-console-v1.0/helm_desk-10-pulse-thirds-and-life.mp4) | 1:49 | [10-pulse-thirds-and-life.md](10-pulse-thirds-and-life.md) |
| 11 | Viewport and Lightspeed Jump | [11-viewport-and-jump.mp4](https://github.com/bottobot/ResumeDash/releases/download/led-console-v1.0/helm_desk-11-viewport-and-jump.mp4) | 1:29 | [11-viewport-and-jump.md](11-viewport-and-jump.md) |
| 12a | Flight stick: PILOT | [12a-pilot.mp4](https://github.com/bottobot/ResumeDash/releases/download/led-console-v1.0/helm_desk-12a-pilot.mp4) | 1:38 | [12-joystick.md](12-joystick.md) |
| 12b | Flight stick: IMPACT | [12b-impact.mp4](https://github.com/bottobot/ResumeDash/releases/download/led-console-v1.0/helm_desk-12b-impact.mp4) | 1:24 | [12-joystick.md](12-joystick.md) |
| 12c | Flight stick: SPOTLIGHT and the shared buttons | [12c-spotlight-and-buttons.mp4](https://github.com/bottobot/ResumeDash/releases/download/led-console-v1.0/helm_desk-12c-spotlight-and-buttons.mp4) | 2:25 | [12-joystick.md](12-joystick.md) |

The videos are rendered from the scripts in `tools/demo_videos/helm_desk/` by `tools/demo_videos/helm_desk_driver.py`. Renders run one at a time on the whole machine, because `make_video.py` takes a lock; one call may name several scripts, which are rendered in turn: `.venv/bin/python tools/demo_videos/make_video.py helm_desk v01_tour v02a_first_start_led_count`. The part 12 scripts are `v12a_pilot`, `v12b_impact` and `v12c_spotlight_and_buttons`.

Also here: behaviour noticed in the source while the videos were made. None of Starship Helm's code was changed for them.

## Inventory

Everything below is checked against `multi_console/programs/helm_desk/`, with the shared corner code and LED power governor in `multi_console/multi/`.

### Screens and views

| Screen / mode | When | What is on it |
|---|---|---|
| **Bridge desk** (`viewer.mode == 'desk'`) | Default | Full 1920 x 720 bridge photograph with animated levers, wheel, dials, needles, glowing brass jacks, 40 glass conduits, capsule glow, galaxy porthole, two breathing jellyfish jars, `SETUP` and `CONSOLES` top right. No text dashboard is drawn (`theme.py` `HelmUI.render`) |
| **Forward viewport** (`rising` -> `viewer`) | Tap the upper starfield window (x 500 to 1500, y 0 to 118; `LOOK` in `viewer.py`) or press `V` | 1.15 s smoothstep camera rise into `viewport-1920x720.png`, with a window-light flash. While you look out the strip shows a calm blue glow (`viewer.py` `LampWash`) |
| **Heart chamber & jump** (`spinning` -> `jumping`) | Tap viewport glass above the bottom 96 px sill, or press `J` / `E` | 5.0 s accelerating orb spin (`engine_spin.py` / `engine_frames.py`), the strip ramping from warm amber to white, then a cut into the 20 s lightspeed clip (`nebula-hyperspace-1920x720.mp4`). The cut lands 9.05 s in, so the star streaks last about 11 s; then the view returns to the still viewport (`viewer.py` `STREAK_AT`, `JUMP_S`, `View.tick`) |
| **LED SETUP** | First start (no `settings.json`), or tap `SETUP` | Modal overlay: `LED COUNT` (default 120), `SUPPLY` (default 5600 mA), `COLOR ORDER` (default `GRB`), `CANCEL`, `SAVE` (`setup_screen.py`) |

### Bridge controls (`theme.py` `TOUCH`, `effect.py` `PARAMS`)

Touch priority (`_photo_hit`): flight sticks first (tier 0), helm wheel second (tier 1), all other controls third (tier 2), picking the nearest control centre. No hit enters the two system corner squares, top left and bottom left, 220 x 220 px each (`clip_hit`).

| Control (`id`) | Where | Gesture | Parameter & effect | Range, default |
|---|---|---|---|---|
| Thrust lever (`thrust`) | Upper left-centre | Drag vertically over 163.5 px of travel (180 px only when the manifest has none); down dims. A tap above the handle brightens by 1/23 of the range; a tap below dims by 1/23 | `brightness`: master level of the strip; the glass shows its colour | `0..255`, default `255` |
| Helm wheel (`wheel`) | Upper centre | Drag rim (more than 8 px from the hub) to rotate hue; a tap under 0.25 s nudges `+15 deg`; a brisk fling coasts (`COAST_TAU = 0.35 s`, up to `900 deg/s`); touch the rim to catch it | `hue = wrap(18 + wheel_deg)` | `-180..180 deg`, default `18 deg` |
| Centre stick (`stick_c`) | Centre | Hold N/S ramps `speed` (0.45 of its range a second); hold E/W ramps `steer` (`0.6/s`). A quick flick steps `speed` by `8 %` or `steer` by `0.12` and springs back | `speed` (wave rate) and `steer` (manual phase offset) | `speed` `0.1..4.0` (`2.245`); `steer` `-1..1` (`-0.35`) |
| Right stick (`stick_r`) | Mid right | Hold N/S or E/W repeats at `3 Hz` (`STICK_R_HZ`); a flick steps once. The far-left stick (`stick_l`) copies its pose and takes no touch | N/S: `bands` (`+-1`); E/W: `shift` (`+-1/24`, wraps after 24) | `bands` `1..6` (`1`); `shift` `0..1` (`0.0`) |
| Upper bat switches 1-6 (`tog_u0..5`) | Upper right row | Tap toggles; a vertical flick (`>= 10 px`) sets the lever direction | `mains` (`True`), `motion` (`True`), `limiter` (`False`, x0.35), `spectrum` (`False`, rainbow), `mirror` (`False`, centre fold), `pulse` (`False`, cosine breath) | Booleans |
| Left bat switches 1-3 (`tog_l0..2`) | Mid left row | Tap or vertical flick | `third0`, `third1`, `third2`: enables or blanks each third of the strip (`i * 3 // n`) | All `True` |
| Side bat switch (`tog_side`) | Right of patch board | Tap or vertical flick | `wash`: each lit colour becomes 60 % of itself plus 40 % of its brightest channel times `#ffd9a8` | `False` |
| White gauge (`gauge_white`) | Left of centre stick | Drag round in the dial plane; a tap steps `+0.15` (above `0.92` it wraps to `0.35`) | `opacity`: overall output multiplier | `0..1`, default `1.0` |
| Pink gauge (`gauge_pink`) | Right of centre stick | Drag round in the dial plane; a tap steps `+0.15` (above `0.90` it wraps to `0.0`) | `drift`: automatic hue rotation (`0.11 * drift` turns a second) and galaxy spin speed | `0..1`, default `0.0` |
| Left dials (`knob_l0..2`) | Mid left | Drag round in the dial plane; a tap steps `+10 %` (wraps past `100 %` to `0 %`) | `floor` (`0.22`), `softness` (`0.50`), `spread` (`0.0`) | `0..1` |
| Middle dials (`knob_m0..1`) | Lower centre-left | Drag round or tap `+10 %` | `pulse_rate` (`0.1..2.0 Hz`, default `0.5`), `pulse_depth` (`0..1`, default `0.6`) | As noted |
| Bottom dials (`knob_b0..3`) | Lower centre-right | Drag round or tap `+10 %` | `saturation` (`0.92`), `width` (`0.38`), `bloom` (`0.90`), `sparkle` (`0.18`) | `0..1` |
| Right dials (`knob_rs`, `knob_rl`) | Lower right | Drag round or tap `+10 %` | `decay` (spark linger, `0.50`), `coupling` (jellyfish bell dip up to 35 %, `0.30`) | `0..1` |
| Comet dials (`knob_ru0`, `knob_ru1`) | Upper far right | Drag round or tap `+10 %` | `tail` (comet length `5..50 %` of the strip, `0.40`), `heads` (`1..4` comets, `0.25`, which is 2) | `0..1` |
| Brass key switch (`key`) | Mid-lower right | Tap turns the key 90 degrees (`0.18 s`) | `chase`: switches soft-edged bands into sharp-headed comets | `False` |
| Rubber cable gland (`gland`) | Lower centre | Press sinks; release latches | `reverse`: flips the travel direction along the strip | `False` |
| Dome buttons (`btn_blue`, `btn_teal`, `btn_violet`) | Lower far right | Tap pulses the dome; the pair is set when the finger lifts | `start` and `end`: Blue-Teal (`#3aa0ff`, `#3dffe0`), Teal-Gold (`#3dffe0`, `#ffe14a`), Violet-Rose (`#c45cff`, `#ff5ea8`) | Preset pairs |
| Faceted gem (`btn_gem`) | Upper left | Tap pulses the gem; fires as the finger lifts | `effect.burst()` sets all sparks to `1.0` at once and startles both jellyfish jars | Momentary |
| Right jellyfish jar (`jelly_r`) | Upper far right | Tap | Triggers the 4 s agitation clip and a strong bell contraction (the bell dips the strip through `coupling`) | Momentary |

### Brass patch jacks (32 sockets, `theme.py` `_jacks`, `effect.py` `UPPER`, `LEFT`)

- **Upper patch board** (`jack_u0..6`, top row = `start`; `jack_v0..6`, bottom row = `end`): 7 colours, Violet (`#c45cff`, default `start`), Ocean Blue (`#3aa0ff`), Teal (`#3dffe0`), Gold (`#ffe14a`), Orange (`#ff7a3c`), Rose (`#ff5ea8`), Warm White (`#fff6ee`, default `end`).
- **Left patch board** (`jack_a0..8`, top row = `sparkle_pigment`; `jack_b0..8`, bottom row = `floor_pigment`): 9 colours, Warm White (`#fff6ee`, default sparkle), Lime (`#7dff5a`), Red (`#ff4d4d`), Lavender (`#b388ff`), Sky (`#8fd4ff`), Amber (`#ffb067`), Pink (`#ff8ad8`), Cyan (`#4de8ff`), Black (`#000000`, default floor: it echoes the band colours into the dark gaps).

The colour names are descriptive. The code stores only the hex values.

### USB flight stick (`joystick.py`, `joy_profiles.py`, `fx.py`)

Hot-plugging a USB flight stick drives the bridge alongside touch (`PILOT` is the default, saved in `joystick.json`). Pressing base buttons **11 + 12** within `0.3 s` cycles **PILOT -> IMPACT -> SPOTLIGHT**, blinking the strip 1, 2 or 3 times and displaying `JOYSTICK: <NAME>` top centre for `2 s`. Buttons 3-6 pick four palettes; 7-10 toggle `motion`, `spectrum`, `mirror`, `pulse`; 11 toggles `wash`; 12 cycles five strip-third combinations. During a lightspeed jump, stick X/Y steers the 2048 x 768 hyperspace window (`+-64 px` X, `+-24 px` Y). The stick never reaches the corner codes, CONSOLES or SETUP.

Any joystick works as a fallback. A device whose name contains "extreme 3d" is preferred, then one whose name contains "logitech". Devices whose names contain "touch" or "ilitek" are never used (`joystick.py` `JoystickManager.__init__`, `_rank`). The full profile tables are on the [flight stick page](12-joystick.md).

### System controls and persistence

- **Three-tap lights-on reset** (`main.py` `lights_code`): 3 quick taps in the top-left 220 x 220 px corner (over the left jellyfish jar) call `ui.reset_lights()`, restoring all 37 parameters to `defaults()` and agitating the left jar. The taps may land anywhere in the square, each within `1.5 s` of the last, and `5 s` in all (`multi/corner_code.py` `GAP_S`, `TOTAL_S`). Stop at three: a fourth quick tap in the same square opens the System menu (see below).
- **Four-tap system menu** (`main.py` `handle_event`): 4 quick taps in the same 220 px square exit to the kiosk system menu (exit code `43`). The third tap has already reset the lights by then.
- **`SETUP` and `CONSOLES`** (top right): `SETUP` opens `LED SETUP`; `CONSOLES` exits to the console picker (exit code `42`, `multi/handover.py`).
- **Files saved** (`host.py`, `storage.py`, `joy_profiles.py`): `state.json` saves after `0.5 s` of quiet glass, or at most `5.0 s` after an unsaved change. `settings.json` saves on `SAVE` inside `LED SETUP` (default `120` LEDs, `5600 mA`, `GRB`). `joystick.json` saves whenever the profile switches. All writes are atomic (`atomic_write_json`).
