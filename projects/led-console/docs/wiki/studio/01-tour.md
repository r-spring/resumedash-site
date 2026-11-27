# Studio 1: A tour of the desk

## Videos

| Part | Video | Length | Captions | Script |
|---|---|---|---|---|
| 1: A tour of the desk | [01-tour.mp4](https://github.com/bottobot/ResumeDash/releases/download/led-console-v1.0/studio-01-tour.mp4) | 1:34 | [srt](../../videos/studio/01-tour.srt) | [md](../../videos/studio/01-tour.md) |

Studio builds a show out of blocks of light laid out on lanes over time, and loops it on your LED strip. This page names every part of the screen so the other pages can refer to them. The tour uses the factory show Three zones (three lanes: Left, Middle, Right); nothing on it changes a show.

## Steps

### 1: A tour of the desk
1. Look at the LED STRIP band under the screen. In the video it shows the strip as it really looks. The preview along the bottom of the screen draws the same show on its own. An amber label means Studio is dimming the strip to protect the power supply.
2. Drag BRIGHTNESS left: the whole strip dims. Drag it back.
3. Tap ON: the strip goes dark and the button reads OFF.
4. Tap OFF: the strip lights again.
5. SETUP opens the panel for strip length, power supply and colour order. CONSOLES leaves Studio for the list of consoles.
6. On the left are three pages. SHOW, open now, is the timeline. The ruler is time, and the orange playhead is the moment playing now.
7. Tap STOP: the playhead stops. The effects on the strip keep moving.
8. Tap PLAY: the show runs on from the playhead.
9. LOOP LENGTH -5s and +5s: the show gets 5 seconds shorter or longer. A show always loops.
10. Each row is a lane: one stretch of the strip. A bar is a block: one effect, playing from its left edge to its right. On Middle, Rainbow is the block under the playhead for the whole show.
11. Tap SEGMENTS: where each lane sits on the strip. Left, Middle and Right are marked on the strip.
12. Tap SHOWS: every saved show is a card.
13. Tap SHOW to come back to the timeline.

No save button: Studio saves a moment after your finger lifts (video 15b).

## Reference

| On screen | Where | What it is for |
|---|---|---|
| STUDIO, *n* LEDS | top left corner | A label: the console's name and the LED COUNT it is set up for. Not a button: that 220 px square belongs to the system menu's corner code. |
| BRIGHTNESS | top row, the long bar | Master brightness of the whole strip, 0 to 255; 0 is off. See [Studio 3](03-power-brightness.md). |
| SETUP | top row, right of the bar | Opens LED SETUP: LED COUNT, SUPPLY, COLOR ORDER. See [Studio 2](02-first-start-setup.md). |
| ON / OFF | top row, right of SETUP | Green ON: the strip is lit; tap to darken it. Red OFF: tap to light it again. |
| CONSOLES | top right | Leaves Studio for the list of consoles. |
| SHOW | left rail, top tab | The timeline page, where a show is built and played. |
| SEGMENTS | left rail, middle tab | Where each lane sits on the strip, and how it is drawn there. |
| SHOWS | left rail, bottom tab | The library: one card per saved show. |
| PLAY / STOP | SHOW page, top left of the timeline | Starts and stops the show's time. See [Studio 4](04-playing-a-show.md). |
| clock | right of PLAY / STOP | Time now / length of the show, as mm:ss.t. |
| LOOP LENGTH -5s +5s | SHOW page, top right | The show 5 s shorter or longer. |
| ruler | under the transport row | The show's time. Tap or drag it to move the playhead. |
| playhead | the orange line over the ruler and lanes | The moment playing now. On each lane, the block under it is what that stretch of strip shows. |
| lane | a row of the timeline | One stretch of the strip; its head shows its name and its LEDs (start–stop). |
| block | a bar on a lane | One effect, from its left edge to its right. The swatch is its first colour; the label is the effect. |
| preview | along the bottom of the screen | The strip drawn live, in the colours Studio means (before the power limit and the colour order). |

## Good to know
- **The LED STRIP band in the videos** is not on the kiosk. It shows the frame Studio sends to the strip, after the power limit (`multi/driver/power_governor.py`, `govern_frame`) and the COLOR ORDER saved in SETUP (`multi/driver/spi_output.py`). Its label gives the current drawn and the supply; it turns amber with "POWER LIMIT: dimmed to N %" while Studio holds the strip back to protect the supply. Three zones at the first-start brightness of 200, on 300 LEDs and a 5.6 A supply, is dimmed by the power limit as the show plays, by an amount that changes with the show (`multi/driver/power_governor.py`, `govern_frame`).
- **The preview is not limited.** It draws Studio's frame before the power limit and the colour order, so it can be brighter than the strip, and its colours are always the ones Studio means (`ui.py`, `StudioUI._draw_preview`).
- **STOP stops time, not the light.** While stopped, what is under the playhead keeps animating (fire flickers, chase runs), because effects are drawn at the wall clock (`engine.py`, `ShowEngine.compute`). [Studio 4a](04-playing-a-show.md) shows it.
- **No save button.** Show edits and the desk's state are written once the finger has been off the glass for 0.5 s, and at the latest 5 s after a change (`host.py`, `Host.maybe_persist`, `PERSIST_QUIET_S`, `PERSIST_DEADLINE_S`). Each file is written through a temp file, fsync and rename, so a power cut leaves the old file or the new one (`storage.py`).
- **The corner square** (top left, 220 px) holds no Studio control: four quick taps there are the system menu's corner code (`ui.py`, `StudioUI._layout`; `multi/corner_code.py`).
- The four factory shows are Warm lamp (loaded at the first start), Three zones, Ocean drift and Ember to twinkle (`show.py`, `factory_shows`).
