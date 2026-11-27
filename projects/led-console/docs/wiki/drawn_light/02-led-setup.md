# Drawn Light 2: LED SETUP

| Part | Video | Length |
|---|---|---|
| 2a First start and LED COUNT | [02a-first-start.mp4](https://github.com/bottobot/ResumeDash/releases/download/led-console-v1.0/drawn_light-02a-first-start.mp4) · [captions](../../videos/drawn_light/02a-first-start.srt) · [script](../../videos/drawn_light/02a-first-start.md) | 1:39 |
| 2b SUPPLY | [02b-supply.mp4](https://github.com/bottobot/ResumeDash/releases/download/led-console-v1.0/drawn_light-02b-supply.mp4) · [captions](../../videos/drawn_light/02b-supply.srt) · [script](../../videos/drawn_light/02b-supply.md) | 1:28 |
| 2c COLOR ORDER | [02c-color-order.mp4](https://github.com/bottobot/ResumeDash/releases/download/led-console-v1.0/drawn_light-02c-color-order.mp4) · [captions](../../videos/drawn_light/02c-color-order.srt) · [script](../../videos/drawn_light/02c-color-order.md) | 1:06 |

LED SETUP tells Drawn Light what strip is plugged in: how many LEDs it has, how much current the power supply can give, and the order the strip expects its colour bytes in. Drawn Light keeps its own LED settings; other consoles have theirs.

## Steps

### 2a First start and LED COUNT
1. On a first start SETUP opens by itself. The strip stays dark until you tap SAVE. LED COUNT starts at 565, the kiosk strip.
2. Tap −100 twice: 365, too few for this 565-LED strip.
3. Tap SAVE. It is not saved yet: segment 3 starts past LED 365 and would be deleted. The panel says `SAVE again to delete segment 3 and its drawing.`
4. Tap SAVE again. The first 365 LEDs light. The last 200 get no data and stay dark. The canvas spreads the 365 LEDs along the whole shape. Segment 3 is gone, drawing and all: two segments are left.
5. Tap SETUP: it opens at the saved values. Nothing changes until SAVE.
6. Tap +100 three times: 665, more than the strip has.
7. Tap SAVE. All 565 LEDs light, and segment 2 stretches to the new end, 665. The last 100 LEDs of the drawing are past the strip, so they are never seen.
8. Tap SETUP, then −100.
9. Tap SAVE. This lowering deletes no segment, so it saves at once: 565 again, and the drawing ends where the strip ends. Segment 3 does not come back.

Recap: LED COUNT must match the strip. Count your LEDs, or read the reel label. A count that deletes segments asks first.

### 2b SUPPLY
1. This strip draws under 4 A of the 5.6 A supply.
2. Tap SETUP. SUPPLY is in milliamps: 5600 mA is 5.6 A.
3. Tap −1000 three times (2600 mA), then SAVE. The amber label says the strip is dimmed to protect a 2.6 A supply. The whole strip is dimmed evenly. The canvas stays bright: only the real strip is limited.
4. Tap SETUP, then −1000 three times. It stops at 500 mA, the lowest.
5. Tap SAVE: half an amp, and the whole strip is held very dim.
6. Tap SETUP, +1000 five times, then +100. Tap SAVE: back to 5.6 A, and no dimming.
7. Set SUPPLY to the rating on your supply, never higher.
8. Tap SETUP, then +1000 three times. It stops at 8000 mA, the highest. Nothing is saved yet.
9. Tap CANCEL: the change is thrown away, still a 5.6 A supply.

Recap: SUPPLY is your supply's rating; the console dims the strip to stay inside it.

### 2c COLOR ORDER
1. Segment 1 is painted amber. With the MIX effect off, only the amber block lights. The strip shows amber.
2. Tap SETUP. This strip is wired GRB, as most are.
3. Tap RGB, then SAVE. Red and green swap, so amber comes out green. The canvas still shows amber: it shows what you drew.
4. Tap SETUP, then GRB, then CANCEL. CANCEL throws the change away: still green.
5. Tap SETUP. BGR, BRG, GBR and RBG are the other wirings.
6. Tap GRB, then SAVE. Amber again.

Recap: COLOR ORDER matches the wiring; only the real strip changes. If the colours are wrong on a new strip, try each order until amber looks amber.

## Reference

| Control | What it does | Range | Default |
|---|---|---|---|
| LED COUNT −100 −10 −1 +1 +10 +100 | How many LEDs the strip has | 1 to 2709 (`multi/driver/config.py` `MAX_LED_COUNT`) | 565 |
| SUPPLY −1000 −500 −100 +100 +500 +1000 | The supply's rating in mA; the strip is kept under 94 % of it (config `HEADROOM`, `multi/driver/power_governor.py` `govern_frame`) | 500 to 8000 (`PSU_MIN_MA`, `PSU_HARD_CEILING_MA`) | 5600 |
| COLOR ORDER GRB RGB BGR BRG GBR RBG | The byte order the strip expects; the chosen one is outlined | six orders | GRB |
| CANCEL | Close without saving | | |
| SAVE | Write settings.json and restart the strip with these values. A count that would delete segments needs a second SAVE | | |

## Good to know
- Until settings.json exists the strip gets only black frames and SETUP opens on every start (`host.py` `Host.step_leds`, `main.py` `App.__init__`).
- Keys act on release, only for the finger that pressed them; Enter on a keyboard also saves (`setup_screen.py` `SetupScreen.handle_event`). The keys never dim at a limit: the value just stops (`setup_screen.py` `SetupScreen._press`).
- A count that would delete segments warns on the first SAVE and deletes on the second. The panel shows `SAVE again to delete segment N and its drawing.` (or `segments 2–3 and their drawing`). Any key that changes a value, CANCEL, or reopening SETUP calls the warning off. A count that deletes nothing saves at once (`host.py` `Host.setup_event`, `Host.count_warning`; `setup_screen.py` `SetupScreen.confirm`, `_press`).
- Segment 1 is never deleted. A segment that starts exactly at the new end is deleted too (`engine.py` `segments_cut_by` uses `s.start >= n` and skips segment 1; `Engine.set_led_count`).
- Raising LED COUNT again stretches the last remaining segment only when that segment reached the old end. Otherwise the added LEDs are a free, dark tail (`engine.py` `Engine.set_led_count`).
- The power governor estimates 60 mA per full-white LED and scales the whole frame so that the brightest LED's estimate stays at or under 50 mA and the total at or under 94 % of SUPPLY (`multi/driver/power_governor.py` `govern_frame`, `config.RATED_MA_PER_LED`, `HEADROOM`). The screen has no current readout.
- If saving fails the panel shows `Save failed. Check the journal.` (`host.py` `apply_settings`).
- settings.json also holds BRIGHTNESS, which is set on the MIX tab.
