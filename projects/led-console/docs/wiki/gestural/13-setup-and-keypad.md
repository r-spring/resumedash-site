# Gestural 13: First-start SETUP and numeric keypad

**SETUP** holds the length of your LED strip, the capacity of its power supply and the colour order of its wiring. It opens by itself on a first start, when there is no `settings.json` yet, and the strip stays dark until you press `SAVE & APPLY`. Reopen it from `SETUP` in the top band at any time.

## Videos

| Part | Video | Length | Captions | Script |
|---|---|---|---|---|
| 13a | [13a-first-start-and-led-count.mp4](https://github.com/bottobot/ResumeDash/releases/download/led-console-v1.0/gestural-13a-first-start-and-led-count.mp4) | 2:25 | [srt](../../videos/gestural/13a-first-start-and-led-count.srt) | [md](../../videos/gestural/13a-first-start-and-led-count.md) |
| 13b | [13b-supply-color-order-and-closing.mp4](https://github.com/bottobot/ResumeDash/releases/download/led-console-v1.0/gestural-13b-supply-color-order-and-closing.mp4) | 2:18 | [srt](../../videos/gestural/13b-supply-color-order-and-closing.srt) | [md](../../videos/gestural/13b-supply-color-order-and-closing.md) |

## Steps

### 13a: First start and LED COUNT
1. Tap `KEYPAD`. The keypad opens on the current count, 300. Digits are added to the end, so clear it first.
2. Tap `CLR`.
3. Type 1, 8, 0. The display reads 180.
4. Tap `MAX`. MAX is the largest count the console takes: 2709.
5. Tap `BKSP`. BKSP takes off the last digit: 270.
6. Tap `MIN`. MIN is the smallest: 1.
7. Tap `CANCEL`. CANCEL closes the keypad and keeps 300.
8. Tap `KEYPAD`.
9. Tap `CLR`.
10. Type 1, 8, 0.
11. Tap `OK`. The panel reads 180 PIXELS.
12. Tap `+50`. 230. The `-50`, `-10` and `+10` buttons step the same way.
13. Tap `-50`.
14. Tap `SAVE & APPLY`. The strip lights: the first 180 LEDs, and the last 120 stay dark. The toast says `HARDWARE SETTINGS APPLIED`. The clock runs on: it does not restart.
15. Tap `SETUP`.
16. Tap `600`.
17. Tap `SAVE & APPLY`. The screen's preview spreads the show over 600 LEDs. On a 300-LED strip, its left half (LEDs 1 to 300) is what the real strip shows. Its right half (LEDs 301 to 600) is past the end, and no strip shows it. Set the real count, or part of each loop plays where there are no LEDs.
18. Tap `SETUP`.
19. Tap `300`. The presets 60, 144, 300 and 600 set common lengths in one tap.
20. Tap `SAVE & APPLY`. All 300 LEDs are in use again, end to end.

Recap: set LED STRIP COUNT to your strip's real length, then SAVE & APPLY.

### 13b: SUPPLY, COLOR ORDER and closing SETUP
Four red loops fill the strip here, at MASTER 100 %: bright, plain red.

1. Tap `SETUP`. POWER SUPPLY CAPACITY: 7500 mA. The console uses at most 94 % of it.
2. Tap `3.0A`.
3. Tap `SAVE & APPLY`. On a 3 A supply the whole strip dims to stay within 94 % of it, 2.82 A.
4. Tap `SETUP`.
5. Tap `KEYPAD` under POWER SUPPLY CAPACITY. It takes milliamps: 500 up to the console's ceiling.
6. Tap `CLR`.
7. Type 7, 5, 0, 0.
8. Tap `OK`.
9. Tap `SAVE & APPLY`. Back to 7.5 A: full brightness. Set the supply to your power supply's label rating, never higher.
10. SUBPIXEL COLOR ORDER must match your strip's wiring. This one is `GRB`. Tap `SETUP`.
11. Tap `RGB`.
12. Tap `SAVE & APPLY`. Red comes out green: the strip reads the colours in the wrong order. The screen still shows red: only the real strip is wrong.
13. Tap `SETUP`.
14. Tap `GRB`.
15. Tap `SAVE & APPLY`. Red again. Try orders until red looks red.
16. Tap `SETUP`.
17. Tap `3.0A`.
18. Tap `CANCEL`. CANCEL closes SETUP and saves nothing: still 7.5 A, still bright.
19. Tap `SETUP`.
20. Tap `144`, `3.0A` and `RGB`.
21. Tap `DEFAULTS`. DEFAULTS puts back 300 LEDs, 7500 mA and `GRB`, not yet saved.
22. Tap `60`.
23. Tap `X`. X closes SETUP without saving, like CANCEL: all 300 LEDs are still lit.

Recap: SUPPLY caps the current, COLOR ORDER fixes the colours; CANCEL and X keep everything as it was.

## Reference
| Setting | Where | Range or choices | Default |
|---|---|---|---|
| `LED STRIP COUNT` | SETUP, first row | 1 to 2709 LEDs. Buttons `-50`, `-10`, `+10`, `+50`; presets 60, 144, 300 and 600; `KEYPAD`. | 300 |
| `KEYPAD` (count) | Under LED STRIP COUNT | Opens the keypad on the current count. `CLR`, the digits, `BKSP`, `MIN` (1), `MAX` (2709), `CANCEL`, `OK`. A digit that would take the value past the maximum is ignored; `OK` clamps the value to the range. | — |
| `POWER SUPPLY CAPACITY` | SETUP, second row | 500 to 8000 mA. Presets 3.0A, 5.0A, 7.5A and 8.0A; `KEYPAD` (milliamps). | 7500 mA (7.5 A) |
| `SUBPIXEL COLOR ORDER` | SETUP, third row | `GRB`, `RGB`, `BGR`, `BRG`, `GBR`, `RBG` | `GRB` |
| `SAVE & APPLY` | SETUP | Saves `settings.json` and applies the LED count, supply and colour order. Nothing else changes: MASTER, QUANTIZE, the clock, the Mixer's crossfader, curve, bus routing and GAIN, and every other setting stay as they were. Toast `HARDWARE SETTINGS APPLIED`. | — |
| `DEFAULTS` | SETUP | Fills in 300 LEDs, 7500 mA and `GRB`. Nothing is saved until `SAVE & APPLY`. | — |
| `CANCEL`, `X`, a tap outside the panel, `Esc` | SETUP | Close without saving. | — |

## Good to know
- On a first start SETUP opens with the toast `SET LED COUNT AND SUPPLY BEFORE OUTPUT`, and the strip stays dark until `SAVE & APPLY` (`main.py` `__init__`, `hardware_configured`).
- The power limit keeps the draw within 94 % of the supply (`config.py` `HEADROOM`). No LED may exceed 50 mA: its red, green and blue together stay at or below 637.5 (`config.py` `MAX_MA_PER_LED`, `RATED_MA_PER_LED`). When a frame is over budget, the whole frame is scaled down (`multi/driver/power_governor.py` `govern_frame`, `max_budget_ma`).
- The Cockpit's HUD shows `GOV: NN%` and `CURRENT`, and the Looper shows `N.N A OF N.N A` (`ui/cockpit_looper.py` `_render_hud`, `ui/looper_deck.py` `update_labels`). The Looper's `N.N A`, the Mixer's `PSU:` chip and the Cockpit's `CURRENT` and `POWER` show the current the strip is sent: after MASTER and the power limit, and 0 while the output is off or before SETUP is saved (`main.py` `update`). The console draws no power label of its own: in the videos, the amber label over the LED STRIP band shows when the strip is being dimmed to protect the supply.
- A count above the strip's real length spreads the show over LEDs that are not there, so on a shorter strip some of the loop plays past the end (`main.py` `apply_settings`).
- The colour order changes the output to the strip only. The screen always shows the true colours (`multi/driver/spi_output.py`).
- `SAVE & APPLY` changes only the LED settings. MASTER, the QUANTIZE grid, the clock, and the Mixer's crossfader, curve, bus routing and GAIN are kept (`main.py` `apply_settings`).
- The keypad opens on the current value. A digit that would pass the maximum is ignored, and `OK` clamps the result to the limits: 1 to 2709 LEDs, and 500 to 8000 mA for the supply (`ui/touch_keypad.py` `NumericTouchKeypad.open`, `_append_digit`, `_handle_confirm`).
