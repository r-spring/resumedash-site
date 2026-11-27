# Engine Bay 2: LED SETUP

LED SETUP tells Engine Bay about the strip it drives: how many LEDs it has (LED COUNT), how much current its power supply can give (SUPPLY), and the order its LEDs expect the colours in (COLOR ORDER). It opens by itself at first start and from the SETUP button afterwards. Nothing changes until SAVE; SAVE restarts the strip with the new values, CANCEL throws them away. These settings belong to Engine Bay only; the other consoles keep their own.

## Videos

| Part | Video | Length | Captions | Script |
|---|---|---|---|---|
| 2a: First start and LED COUNT | [02a-first-start-led-count.mp4](https://github.com/bottobot/ResumeDash/releases/download/led-console-v1.0/engine_bay-02a-first-start-led-count.mp4) | 2:02 | [srt](../../videos/engine_bay/02a-first-start-led-count.srt) | [md](../../videos/engine_bay/02a-first-start-led-count.md) |
| 2b: SUPPLY | [02b-supply.mp4](https://github.com/bottobot/ResumeDash/releases/download/led-console-v1.0/engine_bay-02b-supply.mp4) | 1:17 | [srt](../../videos/engine_bay/02b-supply.srt) | [md](../../videos/engine_bay/02b-supply.md) |
| 2c: COLOR ORDER | [02c-color-order.mp4](https://github.com/bottobot/ResumeDash/releases/download/led-console-v1.0/engine_bay-02c-color-order.mp4) | 1:03 | [srt](../../videos/engine_bay/02c-color-order.srt) | [md](../../videos/engine_bay/02c-color-order.md) |

## Steps

### 2a: First start and LED COUNT
1. At first start the strip stays dark and LED SETUP opens by itself. LED COUNT starts at 565, the strip the panel was built for.
2. Tap CANCEL: the strip stays dark until you SAVE. The tubes on the screen glow anyway: only the real strip waits.
3. Tap SETUP, then SAVE: the strip lights, all 565 LEDs. The amber label means the console is dimming the strip to protect the power supply.
4. Tap SETUP, then -100: 465, but nothing changes until SAVE. Tap SAVE: the light now fits in 465 LEDs, and the last 100 stay dark.
5. Tap SETUP, then +100 twice: 665, more LEDs than the strip has. Tap SAVE: the last 100 go past the strip's end.
6. Tap zone 16: nothing changes, because zone 16 lies past the strip's end. Tap it again.
7. Tap SETUP, -100, then +10: 575, since -10, -1, +1 and +10 are the fine steps. Tap -10, then SAVE: 565 again, and the light fills the strip exactly.
8. Tap SETUP, then -100 six times: it stops at 1, the smallest count. Tap zone 1: nothing happens, because the panel behind LED SETUP ignores touches. Tap CANCEL: still 565.

Recap: set LED COUNT to your strip's exact length, then SAVE.

### 2b: SUPPLY
1. The amber label means the strip wants more than 94 % of the 5.6 A supply, so it is dimmed.
2. Tap SETUP. SUPPLY is in milliamps: 5600 mA is 5.6 A.
3. Tap -1000 three times (2600 mA), then SAVE: a 2.6 A supply. The whole strip dims, end to end. The tubes on the screen stay bright: only the real strip is limited.
4. Tap SETUP, -1000 twice, then -100 twice: it stops at 500 mA, the minimum.
5. Tap CANCEL: the change is thrown away, still a 2.6 A supply.
6. Tap SETUP, +1000 six times, then +100: still 8000 mA, the maximum.
7. Tap SAVE: no limit now. The label turns grey and the strip is brighter.

Recap: SUPPLY caps the current; the amber label shows when it acts. Set SUPPLY to your supply's label rating, never higher.

### 2c: COLOR ORDER
1. The panel asks for red and orange, and the two swatches are ringed on the rail. The strip shows red and orange.
2. Tap SETUP. GRB is chosen: the order this strip is wired in.
3. Tap RGB, then SAVE: red comes out green, because the strip reads the colours in the wrong order. COMPUTED STRIP stays red: only the real strip is wrong.
4. Tap SETUP, then BGR, then SAVE: another wrong order. Red comes out violet-blue.
5. Tap SETUP. There are six orders to try: pick the one where red looks red.
6. Tap GRB, then SAVE: red and orange again.

Recap: try orders until red looks red, then SAVE.

## Reference
| Control | Where | What it does | Range | Default |
|---|---|---|---|---|
| LED COUNT -100 -10 -1 +1 +10 +100 | Top row | How many LEDs Engine Bay drives. The light and the 16 zones are spread over this many | 1 to 2709 | 565 |
| SUPPLY -1000 -500 -100 +100 +500 +1000 | Middle row | The supply's rating in mA. The strip is kept under 94 % of it | 500 to 8000 mA | 5600 mA |
| COLOR ORDER GRB RGB BGR BRG GBR RBG | Bottom row | The order the colour bytes are sent in. The chosen key has a teal edge | six orders | GRB |
| CANCEL | Bottom left | Close without saving | | |
| SAVE | Bottom right | Write the settings, restart the strip, close | | |

## Good to know
- Before the first SAVE the strip gets only black frames, though the screen shows the light (`host.py` `step_leds`: `self._black` while `led_configured` is false).
- Keys act on release, and only for the finger that pressed them (`setup_screen.py` `handle_event`). A step past either end stops at the end (`_press`).
- SAVE writes `settings.json` atomically, stops the LED output (blank, close SPI) and starts it again with the new count, supply and order (`host.py` `apply_settings`).
- A new LED COUNT also makes a new effect. It starts at running position 0, so with the default position of -0.35 the bright patch sits about 88 % along the strip, not at its start. The glints and the HUE DRIFT offset are reset too (`host.py` `_resize`; `effect.py` `__init__`, `compute`).
- A LED COUNT above the strip's real length sends data past its end, and the end of the light is lost. At 665 on the 565-LED strip, zone 16 (LEDs 624 to 664) lies wholly past the end, so switching it changes nothing (`effect.py`: the pattern is spread over LED COUNT). A count below the real length leaves the far end dark: 465 leaves the last 100 LEDs dark.
- LED COUNT stops at 1 at the bottom and at 2709 at the top. Reaching 2709 by the steps is slow (`setup_screen.py` `_press`; `multi/driver/config.py` `MAX_LED_COUNT`).
- While LED SETUP is open, touches elsewhere on the panel do nothing: tapping zone 1 on the rail does nothing. CONSOLES and the corner code still work (`main.py` `handle_event`, which handles them before the modal check; `host.py` `setup_event`).
- The panel's subtitle reads "This strip only. Every console keeps its own settings." (`setup_screen.py` `draw`).
- If saving fails the panel shows "Save failed. Check the journal." (`host.py` `apply_settings`). It needs a disk fault to happen.
- `settings.json` also holds a brightness ceiling (0 to 255, 255 unless edited by hand); LED SETUP does not show it (`storage.py`).
- The power limit: total current is kept under 94 % of SUPPLY and each LED under 50 mA, at 60 mA per full-white LED; the whole strip is scaled evenly (`multi/driver/power_governor.py` `govern_frame`).
