# System menu 5: LED settings for two consoles

| Part | Topic | File | Length |
|---|---|---|---|
| 5a | LED COUNT, from the System menu | [05a-leds-count.mp4](https://github.com/bottobot/ResumeDash/releases/download/led-console-v1.0/system-05a-leds-count.mp4) · [captions](../../videos/system/05a-leds-count.srt) · [script](../../videos/system/05a-leds-count.md) | 1:26 |
| 5b | MAX BRIGHTNESS and SUPPLY LIMIT | [05b-leds-brightness-supply.mp4](https://github.com/bottobot/ResumeDash/releases/download/led-console-v1.0/system-05b-leds-brightness-supply.mp4) · [captions](../../videos/system/05b-leds-brightness-supply.srt) · [script](../../videos/system/05b-leds-brightness-supply.md) | 1:25 |

LEDS sets the strip for Engine Bay and Gestural without opening them: how many LEDs, how much current the supply can give, and (Engine Bay only) a brightness ceiling. A value is saved at once when you tap DONE, into that console's own settings file, and the console uses it the next time it starts. The other consoles are set up from inside themselves.

## 5a: LED COUNT, from the System menu
1. Tap LEDS. Engine Bay is not set up yet, so its defaults show. Gestural has no brightness here: its MASTER fader sets it.
2. Tap Engine Bay's LED COUNT. The first change asks first: CONTINUE saves every default with it, and Engine Bay skips its own LED SETUP. KEEP writes nothing.
3. Tap CONTINUE. A keypad opens, showing the value now (`NOW 565`) and the allowed range (`1 TO 2709`).
4. Type 3000, then tap DONE. Out of range: toast `1 TO 2709`, refused, and the keypad stays open.
5. Tap CLEAR. The field is emptied in one tap.
6. Type 300, then tap DONE. Saved at once: toast `SAVED`, the value reads 300, and the column reads `SAVED SETTINGS`. Engine Bay reads it when it next starts.
7. Tap BACK.
8. Tap EXIT TO ENGINE BAY. Engine Bay starts straight away, with no LED SETUP of its own. This strip has 565 LEDs, and only the first 300 light; the other 265 are not driven, so they stay dark. Set LED COUNT to the number of LEDs your strip really has.

## 5b: MAX BRIGHTNESS and SUPPLY LIMIT
Engine Bay is set up for 300 LEDs, a 5600 mA supply and MAX BRIGHTNESS 255.

1. Tap the top-left corner four times. The System menu opens in Engine Bay's place.
2. Tap LEDS.
3. Tap Engine Bay's MAX BRIGHTNESS. The keypad opens empty.
4. Type 128, then tap DONE. Saved: 128 of 255.
5. Tap BACK.
6. Tap EXIT TO ENGINE BAY. Engine Bay starts again: half as bright, drawing half the current. Use MAX BRIGHTNESS to keep a room-sized strip from glaring.
7. Tap the top-left corner four times.
8. Tap LEDS.
9. Tap Engine Bay's SUPPLY LIMIT.
10. Type 1000, then tap DONE. Saved: a 1 A supply.
11. Tap BACK.
12. Tap EXIT TO ENGINE BAY. In the videos the strip's label turns amber, `POWER LIMIT: dimmed to N %`: Engine Bay dims the strip to protect the supply. The two multiply: half brightness, then dimmed further to fit 1 A. Set SUPPLY LIMIT to what your power supply can give.

## Reference

| Row | Engine Bay | Gestural | Range | What it changes |
|---|---|---|---|---|
| LED COUNT | yes (default 565) | yes (default 300) | 1 to 2709 | How many LEDs the console drives |
| SUPPLY LIMIT | yes (default 5600 mA) | yes (default 7500 mA) | 500 to 8000 mA | The current the console's power governor allows (94 % of it) |
| MAX BRIGHTNESS | yes (default 255) | `SET WITH ITS MASTER FADER` | 0 to 255 | Engine Bay only: a ceiling on its own brightness (at 128 its brightest is half) |

## Good to know
- The first change for an Engine Bay that is not set up asks first (5a, step 2). CONTINUE saves all its defaults, colour order GRB included, and Engine Bay will not show its first-start SETUP (`screens/leds.py` `LedsScreen.edit`, `FIRST_SAVE_Q`, `OWN_SETUP`; `leds.engine_bay_save`, `engine_bay/host.py` `led_configured`). KEEP writes nothing. The question is not asked again once Engine Bay's `settings.json` exists, and Gestural is never asked.
- Saved atomically into `<state root>/engine_bay/settings.json` and `<state root>/gestural/settings.json` (`screens/leds.py` `engine_bay_save`, `gestural_save`); a write that fails shows `SAVE FAILED`.
- Engine Bay's file is written through its own `storage.save_settings`, which also clamps every value; Gestural's through `PowerGovernor.save_settings`, which keeps any keys it does not own (its colour order among them).
- Nothing changes on the strip while the System menu is open: the console reads the file when it starts (`APPLIES WHEN THE CONSOLE STARTS`).
- The LED count is the length of the frame the console drives. LEDs past it are not driven: the console sends them nothing, not even black (`multi/driver/spi_output.py` `SpiOutput.__init__`, `blank`). The strip in 5a has 565 LEDs, and only the first 300 light.
- MAX BRIGHTNESS and SUPPLY LIMIT multiply. MAX BRIGHTNESS 128 halves the brightest, and SUPPLY LIMIT 1000 mA dims the strip further (`engine_bay/host.py` `Host.step_leds`; `multi/driver/power_governor.py`). In the videos an amber `POWER LIMIT: dimmed to N %` label shows it (`tools/demo_videos/engine_bay_driver.py` `strip_label`).
- Saving any Gestural value creates `<state root>/gestural/settings.json`, and Gestural then counts as set up: its first-start SETUP does not open, its output is no longer held black, and LED COUNT stays at its default 300 unless set (`programs/gestural/main.py`, `hardware_configured = config.settings_file().exists()`). Not shown in the videos.
- The number keypad takes at most 6 digits and has `clear`, `backspace`, `done` and `cancel`. Out of range, it shows toast `<lo> TO <hi>` and stays open (`ui.py` `NumberEntry`, `max_len=6`).
