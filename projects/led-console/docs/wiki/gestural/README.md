# Gestural LED Console (`gestural`)

Gestural is a four-track finger-painted LED loop console. Instead of programming static patterns, you sweep your finger across touch ribbons: horizontal position aims the light along the LED strip, vertical height sets how wide the light is, and lifting your finger closes a repeating loop. Four tabs, **1 LOOPER**, **2 SCULPTOR**, **3 MIXER** and **4 COCKPIT**, show, edit, mix and perform the same four loops live on your strip.

Source: `multi_console/programs/gestural/` (`main.py` `GesturalConsoleApp`, `MasterNavigationBar`, `_strip_frame`, `load_scene`, `save_session`, `maybe_persist`, `apply_settings`; `config.py` paths and hardware constants; `control.py` remote socket; `engine/spline.py` `GesturePoint` and `CatmullRomSpline`; `engine/track.py` `LoopTrack`; `engine/compositor.py` `Compositor` and `calculate_crossfader_gains`; `engine/scene_store.py` presets and atomic JSON saves; `ui/looper_deck.py` `GesturalLooperDeck`; `ui/spline_sculptor.py` `SplineSculptorLab`; `ui/performance_mixer.py` `PerformanceMixer`; `ui/cockpit_looper.py` `CockpitLooperConsole`; `ui/touch_keypad.py` `SettingsDialog` and `NumericTouchKeypad`).

## Videos

Captioned how-to videos, one per part, rendered from the real program (see [how they are made](../demo-videos/authoring-guide.md); one render runs at a time on the machine). Every topic page stands on its own for anyone reading without video.

| Part | Topic | Video | Length | Wiki page |
|---|---|---|---|---|
| 1 | Four views of one set of loops | [01-four-views.mp4](https://github.com/bottobot/ResumeDash/releases/download/led-console-v1.0/gestural-01-four-views.mp4) | 1:11 | [01-four-views.md](01-four-views.md) |
| 2 | Drawing a loop on a ribbon | [02-draw-a-loop.mp4](https://github.com/bottobot/ResumeDash/releases/download/led-console-v1.0/gestural-02-draw-a-loop.mp4) | 1:08 | [02-draw-a-loop.md](02-draw-a-loop.md) |
| 3 | Overdubbing with DUB and replacing with REC | [03-dub-and-replace.mp4](https://github.com/bottobot/ResumeDash/releases/download/led-console-v1.0/gestural-03-dub-and-replace.mp4) | 1:10 | [03-dub-and-replace.md](03-dub-and-replace.md) |
| 4 | Hiding and isolating loops with MUTE and SOLO | [04-mute-and-solo.mp4](https://github.com/bottobot/ResumeDash/releases/download/led-console-v1.0/gestural-04-mute-and-solo.mp4) | 1:07 | [04-mute-and-solo.md](04-mute-and-solo.md) |
| 5 | Tempo, TAP and QUANTIZE | [05-tempo-and-quantize.mp4](https://github.com/bottobot/ResumeDash/releases/download/led-console-v1.0/gestural-05-tempo-and-quantize.mp4) | 1:50 | [05-tempo-and-quantize.md](05-tempo-and-quantize.md) |
| 6 | Loop length BARS, transport and clearing | [06-bars-and-clear.mp4](https://github.com/bottobot/ResumeDash/releases/download/led-console-v1.0/gestural-06-bars-and-clear.mp4) | 1:40 | [06-bars-and-clear.md](06-bars-and-clear.md) |
| 7 | Reshaping Track 1 in Spline Sculptor | [07-sculptor-nodes-and-tools.mp4](https://github.com/bottobot/ResumeDash/releases/download/led-console-v1.0/gestural-07-sculptor-nodes-and-tools.mp4) | 1:53 | [07-sculptor-nodes-and-tools.md](07-sculptor-nodes-and-tools.md) |
| 8 | Speed, reverse, phase and trails in Sculptor | [08-sculptor-macros.mp4](https://github.com/bottobot/ResumeDash/releases/download/led-console-v1.0/gestural-08-sculptor-macros.mp4) | 1:38 | [08-sculptor-macros.md](08-sculptor-macros.md) |
| 9 | Channel faders, gain and the A/B crossfader | [09-mixer-faders-and-crossfader.mp4](https://github.com/bottobot/ResumeDash/releases/download/led-console-v1.0/gestural-09-mixer-faders-and-crossfader.mp4) | 1:55 | [09-mixer-faders-and-crossfader.md](09-mixer-faders-and-crossfader.md) |
| 10 | Blend modes, punch pads and BLACKOUT | [10-mixer-blend-and-punches.mp4](https://github.com/bottobot/ResumeDash/releases/download/led-console-v1.0/gestural-10-mixer-blend-and-punches.mp4) | 1:44 | [10-mixer-blend-and-punches.md](10-mixer-blend-and-punches.md) |
| 11a | Cockpit MASTER, RECORD and FREEZE | [11a-cockpit-master-record-freeze.mp4](https://github.com/bottobot/ResumeDash/releases/download/led-console-v1.0/gestural-11a-cockpit-master-record-freeze.mp4) | 1:41 | [11-cockpit.md](11-cockpit.md) |
| 11b | Cockpit tracks, faders and knobs | [11b-cockpit-tracks-and-knobs.mp4](https://github.com/bottobot/ResumeDash/releases/download/led-console-v1.0/gestural-11b-cockpit-tracks-and-knobs.mp4) | 1:57 | [11-cockpit.md](11-cockpit.md) |
| 11c | Cockpit transport, TAP, REVERSE and QUANT | [11c-cockpit-transport-and-tempo.mp4](https://github.com/bottobot/ResumeDash/releases/download/led-console-v1.0/gestural-11c-cockpit-transport-and-tempo.mp4) | 1:55 | [11-cockpit.md](11-cockpit.md) |
| 12 | Factory presets, SAVE and LOAD | [12-presets-save-and-load.mp4](https://github.com/bottobot/ResumeDash/releases/download/led-console-v1.0/gestural-12-presets-save-and-load.mp4) | 1:41 | [12-presets-save-and-load.md](12-presets-save-and-load.md) |
| 13a | First start and LED COUNT | [13a-first-start-and-led-count.mp4](https://github.com/bottobot/ResumeDash/releases/download/led-console-v1.0/gestural-13a-first-start-and-led-count.mp4) | 2:25 | [13-setup-and-keypad.md](13-setup-and-keypad.md) |
| 13b | SUPPLY, COLOR ORDER and closing SETUP | [13b-supply-color-order-and-closing.mp4](https://github.com/bottobot/ResumeDash/releases/download/led-console-v1.0/gestural-13b-supply-color-order-and-closing.mp4) | 2:18 | [13-setup-and-keypad.md](13-setup-and-keypad.md) |

The how-to on how the strip, MASTER, QUANTIZE, taps on an empty ribbon and saving behave together is on [usability.md](usability.md).

## Inventory

Each section names the source file that implements it.

### Top band (`main.py` `MasterNavigationBar`)

| Control | Where | What it does |
|---|---|---|
| `1 LOOPER`, `2 SCULPTOR`, `3 MIXER`, `4 COCKPIT` | Top left | Switches the view. The clock keeps running on every tab. |
| `LEDS ON` | Left of `SAVE`, shown only while the output is off | Turns the strip output back on. It appears only after the phone remote's `power.off` (toast `LEDS OFF BY REMOTE`). |
| `MASTER NN%` | Left of `SAVE` (or of `LEDS ON` while it shows) | The console brightness, from the Cockpit's MASTER fader, 0 to 100 %. Each show sets its own. On the Mixer it is drawn on two lines, right of BLACKOUT. |
| `SAVE` | Top right | Writes Last Session now and shows the toast `SESSION SAVED`. |
| `LOAD` | Top right | Loads Last Session (toast `LAST SESSION`). While the loops playing came from a PRESET (changed or not, also after a restart), it brings back your loops from before it (toast `YOUR LOOPS BEFORE PRESET`). See page 12. |
| `PRESET` | Top right | Loads the next of the four shows. See page 12. |
| `SETUP` | Top right | Opens the hardware settings. See page 13. |
| `CONSOLES` | Far top right | Exits to the console picker (exit code 42). |
| Corner code | Top left, 220 x 220 px | Four quick taps open the kiosk system menu (exit code 43). |

### 1 LOOPER (`ui/looper_deck.py` `GesturalLooperDeck`)

- **Top band**: `PAUSE` / `RUN` (stops and starts the clock), `RESET` (clock to `BAR 1.1 00:00.0`), `CLEAR ALL`, the BPM readout with `-` and `+`, `TAP`, and `QUANTIZE`. Pages 5 and 6.
- **Four rows**, one per loop: name, status, level bar, ribbon and buttons. A row takes its name and colour from the loaded show. The status reads `EMPTY`, `PLAYING`, `RECORDING`, `OVERDUB`, `MUTED` or `SOLO`.
- **Row buttons**: `REC`, `DUB`, `CLR` on the top row; `MUTE`, `SOLO`, `BARS` below. Pages 3, 4 and 6.
- **Ribbon**: X is the strip position, Y is the width of the light. Pages 2 and 3.

### 2 SCULPTOR (`ui/spline_sculptor.py` `SplineSculptorLab`)

Edits Track 1's loop as a curve. The left panel has four tools (Select, Smooth, Distort, Scale) and the ACTIVE SPLINES list. The right panel has LOOP SPEED (`0.5x`, `1x`, `2x`, `4x`), Reverse, PHASE SHIFT, the Spline Smoothing Jitter Filter, TRAIL ECHO DIFFUSION (ON or OFF) with Decay Tail, and Apply Macro Modifiers. Pages 7 and 8.

### 3 MIXER (`ui/performance_mixer.py` `PerformanceMixer`)

Four channel strips, `CH 1` to `CH 4`, each with GAIN, the blend buttons `ADD`, `SCR`, `MPY` and `CDG`, a level fader, `M` and `S`, and a bus `A`, `THRU` or `B`. In the centre: `MOTOR SNAP 0dB`, the A/B crossfader with its curves (`CONST PWR`, `LINEAR`, `FAST CUT`, `EXP`), and four punch pads (`STROBE PUNCH`, `GLITCH STUTTER`, `REVERSE ALL`, `FREEZE LOOP`). `BLACKOUT` is in the top band. Pages 9 and 10.

### 4 COCKPIT (`ui/cockpit_looper.py` `CockpitLooperConsole`)

Left: six knobs (INPUT GAIN, TRACK LEVEL, LOOP LENGTH, DECAY TAIL, SMOOTHING, MASTER BPM) and the buttons `TAP BPM`, `REVERSE` and `QUANT`. Centre: the ribbon, the HUD, and `RECORD`, `PLAY`, `OVERDUB`, `STOP`, `CLEAR` and `FREEZE`. Right: the `TRK 1` to `TRK 4` faders and buttons, `MUTE TRACK`, `SOLO TRACK`, and the MASTER fader. Page 11.

### SETUP and saved files (`ui/touch_keypad.py` `SettingsDialog`, `engine/scene_store.py`)

- **SETUP**: `LED STRIP COUNT` (1 to 2709, default 300), `POWER SUPPLY CAPACITY` (500 to 8000 mA, default 7500 mA) and `SUBPIXEL COLOR ORDER` (`GRB`, `RGB`, `BGR`, `BRG`, `GBR`, `RBG`; default `GRB`). Page 13.
- **Files**, in the program's state folder (`config.py` `state_dir`): `settings.json` on `SAVE & APPLY`; `scenes/last_session.json` once input has settled (0.5 s quiet, at most 5 s after a change), on `SAVE`, and at exit; the four starter shows in `scenes/*.json`, installed when missing; `scenes/before_preset.json` when a PRESET replaces your own loops (not a show's).
