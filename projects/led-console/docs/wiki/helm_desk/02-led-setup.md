# Helm Desk 2: LED SETUP

`LED SETUP` tells Starship Helm about the physical LED strip wired to the Pi: how many pixels it has (`LED COUNT`), the rating of its power supply (`SUPPLY`), and the byte order its LEDs expect (`COLOR ORDER`). It opens on first start and whenever you tap `SETUP` at the top right. Changes take effect only when you tap `SAVE`; `CANCEL` discards them. Starship Helm keeps these settings in its own `settings.json`, separate from the other consoles.

## Videos

| Part | Video | Length | Captions | Script |
|---|---|---|---|---|
| 2a: First start and LED COUNT | [02a-first-start-led-count.mp4](https://github.com/bottobot/ResumeDash/releases/download/led-console-v1.0/helm_desk-02a-first-start-led-count.mp4) | 1:25 | [srt](../../videos/helm_desk/02a-first-start-led-count.srt) | [md](../../videos/helm_desk/02a-first-start-led-count.md) |
| 2b: SUPPLY | [02b-supply.mp4](https://github.com/bottobot/ResumeDash/releases/download/led-console-v1.0/helm_desk-02b-supply.mp4) | 1:20 | [srt](../../videos/helm_desk/02b-supply.srt) | [md](../../videos/helm_desk/02b-supply.md) |
| 2c: COLOR ORDER | [02c-color-order.mp4](https://github.com/bottobot/ResumeDash/releases/download/led-console-v1.0/helm_desk-02c-color-order.mp4) | 0:53 | [srt](../../videos/helm_desk/02c-color-order.srt) | [md](../../videos/helm_desk/02c-color-order.md) |

## Steps

### 2a: First start and LED COUNT
1. On first start, with no `settings.json`, `LED SETUP` opens by itself and the real strip stays dark. `LED COUNT` starts at 120.
2. Tap `CANCEL`. The desk works and its glass conduits glow; the real strip waits.
3. Tap `SETUP`.
4. Tap `SAVE`. The real strip lights up.
5. Tap `SETUP`.
6. Tap `-10` four times. `80` is chosen; the strip still runs 120 until you save.
7. Tap `SAVE`. Only 80 LEDs are driven, and the last 40 stay dark. The pattern now fits 80 LEDs: the band moves and narrows.
8. Tap `SETUP`.
9. Tap `+10` six times. `140` is on screen.
10. Tap `SAVE`. 140 is more than the strip has: the band runs off the end.
11. Tap `SETUP`. The keys step by 1 or by 100.
12. Tap `-10` twice, then `SAVE`. Back to 120: the band fits the strip again.

Recap: set `LED COUNT` to the number of LEDs on your strip. Too few leaves the end dark; too many runs off it.

### 2b: SUPPLY
1. Tap `SETUP`. `SUPPLY` is in milliamps: `5600` mA is 5.6 A.
2. Tap `-1000` five times.
3. Tap `-500` twice. `SUPPLY` stops at `500` mA, the lowest.
4. Tap `SAVE`. A tiny supply: the physical strip dims to a few percent (8 % in the video). The glass conduits stay bright, because only the real strip is held back.
5. Tap `SETUP`. The keys step by 100 or by 500 mA.
6. Tap `+1000` eight times. `SUPPLY` stops at `8000` mA, the highest.
7. Tap `SAVE`. At 8 A nothing is held back for this strip, and the amber label in the videos is gone.
8. Tap `SETUP`.
9. Tap `-1000`. `7000` mA shows on screen, not yet saved.
10. Tap `CANCEL`. The supply stays at 8.0 A.

Recap: set `SUPPLY` to the rating on your power supply, never above it. The strip never draws more than your supply can give.

### 2c: COLOR ORDER
1. On the usual `GRB` order, red stays red. Tap `SETUP`. Six orders cover every way a strip can be wired.
2. Tap `RGB`.
3. Tap `SAVE`. Wrong order: the strip turns green; the desk stays red.
4. Tap `SETUP`.
5. Tap `BGR`.
6. Tap `SAVE`. On `BGR`, red comes out blue.
7. Tap `SETUP`.
8. Tap `GRB`.
9. Tap `SAVE`. Back on `GRB`: red again.

Recap: COLOR ORDER fixes swapped colours; the desk itself never changes. If colours look wrong after wiring, try the orders until red shows red.

## Reference
| Control | Where | What it does | Range | Default |
|---|---|---|---|---|
| `LED COUNT` (`-100 -10 -1 +1 +10 +100`) | Top row | Sets how many LEDs are driven; the bands and strip thirds rescale to that count | `1` to `2709` | `120` |
| `SUPPLY` (`-1000 -500 -100 +100 +500 +1000`) | Middle row | Sets the power supply rating in mA; the strip's draw is held to 94 % of it | `500` to `8000` mA | `5600` mA |
| `COLOR ORDER` (`GRB RGB BGR BRG GBR RBG`) | Bottom row | Sets the byte order sent to the strip | 6 orders | `GRB` |
| `CANCEL` | Bottom left | Closes LED SETUP without applying edits | — | — |
| `SAVE` | Bottom right | Writes `settings.json`, restarts the LED output and closes | — | — |

## Good to know
- Until `settings.json` exists, the strip is sent black on every frame, while the desk still computes its frame for the glass conduits (`host.py` `step_leds`, `led_configured`).
- Changing `LED COUNT` builds a new effect for the new count, and the three strip thirds are split evenly across it, `i * 3 // n` (`host.py` `apply_settings`, `_resize`; `effect.py` `HelmEffect.__init__`).
- The power governor holds the strip to 94 % of `SUPPLY`, which is 5.26 A at the 5.6 A default. It caps any one LED at 50 mA, and estimates a LED at full white as 60 mA (`multi/driver/config.py` `HEADROOM`, `MAX_MA_PER_LED`, `RATED_MA_PER_LED`; `multi/driver/power_governor.py` `govern_frame`).
- A warm-white LED at full draws about 58 mA by that estimate, so the 50 mA cap trims a full warm-white strip to about 86 % at any supply (`power_governor.py` `govern_frame`, `peak_ma`).
- `SAVE` also answers the Enter key. If the write fails, the panel shows "Save failed. Check the journal." and stays open (`setup_screen.py` `handle_event`; `host.py` `apply_settings`).
- The panel's subtitle reads "This strip only. Each console keeps its own settings." Its footer note reads "Saving restarts the strip." (`setup_screen.py` `draw`).
- While LED SETUP is open, touches and flight-stick momentaries are released, but `CONSOLES` at the top right still works (`theme.py` `tick`, `handle_joystick`; `main.py` `handle_event`).
