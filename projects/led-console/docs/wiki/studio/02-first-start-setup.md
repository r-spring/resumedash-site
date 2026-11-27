# Studio 2: First start and LED SETUP

## Videos

| Part | Video | Length | Captions | Script |
|---|---|---|---|---|
| 2a: First start and LED COUNT | [02a-first-start-led-count.mp4](https://github.com/bottobot/ResumeDash/releases/download/led-console-v1.0/studio-02a-first-start-led-count.mp4) | 2:14 | [srt](../../videos/studio/02a-first-start-led-count.srt) | [md](../../videos/studio/02a-first-start-led-count.md) |
| 2b: SUPPLY | [02b-supply.mp4](https://github.com/bottobot/ResumeDash/releases/download/led-console-v1.0/studio-02b-supply.mp4) | 1:50 | [srt](../../videos/studio/02b-supply.srt) | [md](../../videos/studio/02b-supply.md) |
| 2c: COLOR ORDER | [02c-color-order.mp4](https://github.com/bottobot/ResumeDash/releases/download/led-console-v1.0/studio-02c-color-order.mp4) | 1:35 | [srt](../../videos/studio/02c-color-order.srt) | [md](../../videos/studio/02c-color-order.md) |
| 2d: A new LED count and your shows | [02d-new-count-refits-shows.mp4](https://github.com/bottobot/ResumeDash/releases/download/led-console-v1.0/studio-02d-new-count-refits-shows.mp4) | 1:45 | [srt](../../videos/studio/02d-new-count-refits-shows.srt) | [md](../../videos/studio/02d-new-count-refits-shows.md) |

LED SETUP tells Studio about the strip it drives: how many LEDs it has (LED COUNT), how much current its power supply can give (SUPPLY), and the order in which it expects red, green and blue (COLOR ORDER). On a new kiosk Studio knows none of this, so the panel opens by itself and the strip gets only black until the settings are saved. The settings belong to Studio alone; other consoles keep their own.

## Steps

### 2a: First start and LED COUNT
LED COUNT spreads each show over exactly the LEDs your strip has. On a new kiosk, LED SETUP opens by itself, and until it is saved the strip gets only black.

1. Start Studio for the first time. LED SETUP opens by itself. The strip is dark, and its label (in the videos) reads "dark until LED SETUP is saved".
2. Tap CANCEL. The show plays on the screen, but the strip stays dark.
3. Quit Studio and start it again. Nothing has been saved, so LED SETUP opens again. Until a SAVE, the panel opens again at every start.
4. LED COUNT starts at 565, the default. This strip has 300.
5. Tap +100 until it stops: it stops at 2709, the most Studio can drive.
6. Tap -100 until it stops: it stops at 1, the least.
7. Tap +100 three times, then -1: 300. Nothing reaches the strip until SAVE.
8. Tap SAVE. The strip lights: red at the first LED, violet at the last. The corner now reads 300 LEDS. (The strip's label turns amber: the rainbow at brightness 200 is more than a 5.6 A supply gives 300 LEDs, so Studio dims it; see 2b.)
9. A wrong count shows on the strip, not on the screen:
   - SETUP, -100, SAVE (count 200): the whole show is squeezed onto the first 200 LEDs and the last 100 stay dark. The preview still looks complete.
   - SETUP, +100 twice, SAVE (count 400): the show runs past the end of the 300-LED strip, and the rainbow stops at blue, so violet is lost. The whole strip dims too, because the power limit budgets current for 400 LEDs, 100 of which are not on the strip: the label falls from 76 % to 57 %.
   - SETUP, -100, SAVE (count 300): red to violet again.
10. Dark at the end means the count is too low; a show cut off means it is too high. Count the LEDs or read the reel, and recount after cutting a strip. Unplug the supply before you touch or work on the strip.

### 2b: SUPPLY
SUPPLY keeps the strip within what your power supply can give.

1. Full orange (Warm lamp) at full brightness would need about 10 A: the label reads POWER LIMIT 52 %. Studio dims the whole strip evenly to stay under 94 % of SUPPLY.
2. Tap SETUP. SUPPLY is in milliamps: 5600 mA is 5.6 A.
3. Tap -1000 five times.
4. Tap -100 twice: it stops at 500 mA, the minimum.
5. Tap SAVE. The strip is almost dark, dimmed to 5 %. The preview stays bright: only the real strip is limited.
6. Tap SETUP.
7. Tap +1000 seven times: 7500 mA.
8. Tap +500.
9. Tap +100: still 8000 mA, the maximum.
10. Tap SAVE. The strip is bright again, dimmed only to 74 %: 300 orange LEDs at full want more than even 8 A.
11. Tap SETUP.
12. Tap -500: 7500 mA, but nothing is saved until SAVE.
13. Tap CANCEL: the change is thrown away, and the supply is still 8 A.
14. With SUPPLY still at 8000 mA, change the show to a few white LEDs on black (a white Chase at INTENSITY 0). The label still reads POWER LIMIT 83 %: full white is always held back. No LED may draw more than 50 mA, so the whole strip dims to match.

Set SUPPLY to your supply's label rating, never higher: an overloaded supply sags, flickers or shuts down.

### 2c: COLOR ORDER
The preview shows what Studio means: red, green and blue. This strip is wired GRB, and GRB is saved, so the two match.

1. Tap SETUP. The six orders are GRB, RGB, BGR, BRG, GBR and RBG; the saved one is outlined.
2. Tap RGB. It is only marked: the strip waits for SAVE.
3. Tap SAVE. On the strip red and green swap. The preview does not change, so this order is wrong. The other orders are wrong in their own ways (see the table below).
4. Tap SETUP.
5. Tap BGR.
6. Tap SAVE. BGR: all three wrong.
7. Tap SETUP.
8. Tap BRG.
9. Tap SAVE. BRG: green and blue swap.
10. Tap SETUP.
11. Tap GBR.
12. Tap SAVE. GBR: red and blue swap.
13. Tap SETUP.
14. Tap RBG.
15. Tap SAVE. RBG: all three wrong.
16. Tap SETUP.
17. Tap GRB.
18. Tap SAVE. GRB: strip and preview match again. Most WS2812B strips are GRB. With wrong colours on a new strip, try each order until strip and preview match.

### 2d: A new LED count and your shows
A new LED COUNT moves the lanes of your shows to fit the strip. A lane is one stretch of the strip; its LEDs are shown under its name. The video loads Three zones with Left red (LEDs 0–100), Middle green (100–200) and Right blue (200–300). The strip has just been made longer: it has 400 LEDs, but LED COUNT is still 300, so the last 100 are dark.

1. Tap SETUP.
2. Tap +100.
3. Tap SAVE. The label turns amber: Studio is dimming the strip to protect the power supply. Right ran to the end of the strip, so it follows the end: now 200 to 400. Left and Middle keep their LEDs.
4. Tap SETUP.
5. Tap -100 twice.
6. Tap SAVE. Count 200: Middle already ended there, so it stays. Right follows the end and is squeezed to one LED, 199–200.
7. Tap SETUP.
8. Tap +100 twice.
9. Tap SAVE. Count 400: Middle now ends at the end too, so it follows: 100–400. Right paints over Middle, so green stops at LED 199. Growing back does not put lanes back.
10. Blocks are times, not LEDs, so none of them moved. Shows you have changed, like this recoloured one, are refitted this way.
11. Tap SHOWS.
12. Tap Ember to twinkle.
13. Tap LOAD. A ready-made show you never changed is rebuilt to fit the new count: halves of 400, so Coals 0–200 and Embers 200–400.

Set LED COUNT first. After a change, fix lanes on the SEGMENTS page.

## Reference

| On screen | Where | What it does | Range | Default |
|---|---|---|---|---|
| SETUP | top row, right of BRIGHTNESS | Opens LED SETUP at the values in use now. | | |
| LED COUNT -100 -10 -1 +1 +10 +100 | panel, first row | Number of LEDs Studio spreads each show over. A key that would pass a limit stops at it. | 1 to 2709 | 565 |
| SUPPLY -1000 -500 -100 +100 +500 +1000 | panel, second row | The LED power supply's rating, in mA. Studio keeps the strip under 94 % of it. | 500 to 8000 mA | 5600 mA |
| COLOR ORDER GRB RGB BGR BRG GBR RBG | panel, third row | The order the strip expects its colour bytes in. Tapping one only marks it (outlined). | six orders | GRB |
| CANCEL | panel, bottom left | Closes the panel; nothing changed on it is kept. | | |
| SAVE | panel, bottom right | Writes the settings, restarts the strip with them and closes the panel. Enter on a keyboard does the same. | | |

What each saved order shows on a strip wired GRB, for lanes that should be red, green, blue (as in video 2c):

| Saved | Left (red) | Middle (green) | Right (blue) |
|---|---|---|---|
| GRB | red | green | blue |
| RGB | green | red | blue |
| BGR | blue | red | green |
| BRG | red | blue | green |
| GBR | blue | green | red |
| RBG | green | blue | red |

## Good to know
- **Black until saved.** Until `settings.json` exists, the strip is sent only black frames, whatever is on the screen; an unreadable settings file counts as never set up (`host.py`, `Host.step_leds`; `storage.py`, `load_settings`). SETUP opens by itself at every start until a save (`main.py`, `App.__init__`). Before the first save the desk runs at the default 565 LEDs.
- **Limits.** LED COUNT 1 to 2709: 2709 is what one 64 KiB SPI transfer carries at 24 bytes per LED after 512 bytes of padding (`multi/driver/config.py`, `MAX_LED_COUNT`). SUPPLY 500 to 8000 mA (`PSU_MIN_MA`, `PSU_HARD_CEILING_MA`). The keys stop at a limit without a message (`setup_screen.py`, `SetupScreen._press`).
- **What SUPPLY does.** The power limiter estimates 60 mA per LED at full white, in proportion to the frame's average level, and scales the whole frame down evenly whenever that would pass 94 % of SUPPLY. It also looks at the brightest LED: when that LED would be estimated above 50 mA (full white is 60 mA), the whole frame is scaled down by the same factor, so one near-white LED dims the whole strip, to at most 83 % for pure white (`multi/driver/power_governor.py`, `govern_frame`; `config.py`, `HEADROOM`, `RATED_MA_PER_LED`, `MAX_MA_PER_LED`). The screen preview is drawn before this, so it can be brighter than the strip.
- **Nothing on the panel acts before SAVE**, and CANCEL throws the panel's changes away (`host.py`, `Host.modal_event`, `apply_settings`). If the settings file cannot be written, the panel shows `Save failed. Check the journal.` (`host.py`, `Host.apply_settings`).
- **COLOR ORDER is never visible on the screen.** The preview always shows the colours Studio means; the order is applied only when the bytes go to the strip (`multi/driver/spi_output.py`). Compare the strip with the preview to find the right order.
- **A new LED COUNT refits every show you have changed** (`host.py`, `Host._resize`; `show.py`, `refit_show`). A lane that ended at the old end of the strip ends at the new end; any other lane keeps its LEDs, clipped to the new length (a lane wholly past the new end shrinks to the last LED, `show.py`, `clean_lane`). Blocks are times and do not move. A ready-made show you have not changed is built again at the new count instead. The desk is rebuilt at the new length (`main.py`, `App._refit_ui`). Where lanes overlap, the later lane paints over the earlier.
- **Shrinking is lossy.** A lane clipped by a smaller count does not come back when the count grows again, and a lane clipped exactly to the new end now counts as running to the end and follows it.
- **The ready-made shows are made at 565 LEDs before the first save** (`host.py`, `Host.__init__`). The first SAVE builds each of them again at the new count, unless it was changed first (`host.py`, `Host._resize`; `show.py`, `factory_shows`). So at 300 LEDs Three zones has even thirds (0–100, 100–200, 200–300), and Ember to twinkle has halves (0–150, 150–300).
- **A brightness ceiling.** `settings.json` also holds `brightness`, a ceiling on the master level (255 by default). It is not on the panel, and SAVE keeps whatever is there (`host.py`, `apply_settings`, `step_leds`; `storage.py`, `clean_settings`).
- Settings are written atomically (temp file, fsync, rename), so a power cut during SAVE leaves the old settings or the new ones (`storage.py`, `save_settings`).
