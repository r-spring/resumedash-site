# Studio 3: Power and brightness

## Videos

| Part | Video | Length | Captions | Script |
|---|---|---|---|---|
| 3a: The ON / OFF button | [03a-on-off.mp4](https://github.com/bottobot/ResumeDash/releases/download/led-console-v1.0/studio-03a-on-off.mp4) | 1:25 | [srt](../../videos/studio/03a-on-off.srt) | [md](../../videos/studio/03a-on-off.md) |
| 3b: The BRIGHTNESS bar | [03b-brightness-bar.mp4](https://github.com/bottobot/ResumeDash/releases/download/led-console-v1.0/studio-03b-brightness-bar.mp4) | 1:31 | [srt](../../videos/studio/03b-brightness-bar.srt) | [md](../../videos/studio/03b-brightness-bar.md) |

Two controls in the top row decide how much light the strip gives. ON / OFF darkens the whole strip at once and brings it back as bright as before. The BRIGHTNESS bar sets the master level of the whole strip, for every show, from 0 to 255, without changing the shows. Brightness 0 and OFF are the same thing. Both are remembered across a restart.

**Safety: OFF only sends black to the strip. The power supply and the strip stay live. Unplug the supply before you touch or work on the strip.**

The first steps of 3b use a plain red block (INTENSITY 200) on a 300-LED strip, as in the videos. A 5.6 A supply carries it at every level (5.0 A at 255). On the same strip, Warm lamp's own orange is held back by the power limit from about level 130 up, so on it the top half of the bar changes nothing on the strip (see Good to know).

## Steps

### 3a: The ON / OFF button
1. Tap ON: the strip goes dark at once, and the button turns red and reads OFF. The bar keeps the level that ON will bring back.
2. The show runs on unseen: the clock and the playhead keep moving.
3. Tap OFF: the strip is back at 200, the level from before, and the show plays on. Brightness 0 is off too.
4. Tap the bar's left end: the strip goes dark and the button reads OFF.
5. Tap OFF: back at 200, the level from before the tap.
6. Tap the middle of the bar: level 128, and the strip is dimmer.
7. Slide the bar slowly to its left end: off again, because the slide ended at 0.
8. Tap OFF: back at 128, the level the slide began at.
9. Use OFF for the night. OFF only sends black to the strip: the power supply and the strip stay live. Unplug the supply before you touch or work on the strip.
10. ON or OFF and the level are kept through a restart (video 15b).

### 3b: The BRIGHTNESS bar
The bar runs from 0 at its left end to 255 at its right end; the number at its right is the level.

1. Tap the right end: 255, full. The strip draws 5.0 A.
2. Tap the middle: half the level, about half the current, 2.5 A.
3. Drag slowly left, then right. The strip follows the finger and stays where it lifts.
4. Drag right, past the end of the bar. Past the end is still 255.
5. Tap the left end: 0 is off, and the button reads OFF.
6. Drag from the left end to the middle: any level above 0 turns the strip back on. From here Warm lamp's own orange is shown, as on a new kiosk.
7. Tap a little right of the middle: 140, 5.2 A, already all this supply allows.
8. Tap the right end: 255, yet still 5.2 A, so no brighter.

Amber label: Studio holds the strip back to protect the power supply. With this show and supply, nothing above about 130 changes the strip. Low for a quiet evening, high for a party. Lower draws less power.

## Reference

| On screen | Where | What it does | Range | Default |
|---|---|---|---|---|
| ON / OFF | top row, between SETUP and CONSOLES | Green ON: tap to darken the strip. Red OFF: tap to light it again. Acts on the press. | | on |
| BRIGHTNESS | top row, the long bar | Master level of the whole strip, set by where the finger is along the bar (tap or drag; past either end counts as that end). 0 is off; any level above 0 turns the strip on. | 0 to 255 | 200 at the first start |

What ON brings back (`ui.py`, `StudioUI._toggle_power`):
1. the level the strip had when it was switched off, or else the last level above 0 the bar was set to, or, after a slide on the bar that ended at 0, the level that slide began at;
2. if there is none, the level the bar shows;
3. if that is 0 too, 200.

## Good to know
- **OFF only sends black.** Power off sends a black frame to the strip at once (`host.py`, `Host._on_brightness_change`), and the screen preview goes black too. Nothing switches the power supply off: the supply and the strip stay live. Unplug the supply before you touch or work on the strip.
- **Sliding to 0, then ON, brings back the level the slide began at.** The desk notes the level when the finger lands on the bar (`ui.py`, `StudioUI._apply`, `_set_bri`). A remote `brightness.set` to 0 is not a slide and is unchanged.
- **The clock runs on while the strip is off.** Studio advances the playhead without drawing, so the clock and the playhead keep moving (`host.py`, `Host.step_leds`; `engine.py`, `ShowEngine.advance`). When the strip comes back it is at the level it had, and the show is at the moment it has reached: nothing jumps, because the return is a hard cut (`engine.py`, `ShowEngine.advance`).
- **What is saved.** The level and on/off are written to `state.json` once the finger has been off the glass for 0.5 s (`host.py`, `Host.state_blob`, `maybe_persist`). After a restart or power cut the strip comes back at the same level, or stays off. A level changed with the finger still on the bar can be lost, because a save waits until the finger lifts, or 5 s at most (`host.py`, `maybe_persist`, `PERSIST_DEADLINE_S`; video 15b).
- **Restart while off.** The strip stays off after a restart, and ON brings back the level from before (`host.py`, `Host.state_blob`, `Host.__init__`, `_power_save_brightness`; video 15b).
- **The power limit can hide the top of the bar.** The light on the strip is the master level times the `brightness` ceiling in `settings.json` (255 unless edited by hand), then held under 94 % of SUPPLY by the power limiter (`host.py`, `step_leds`; `multi/driver/power_governor.py`, `govern_frame`). With the factory Warm lamp on 300 LEDs and a 5.6 A supply, the strip draws 5.2 A at every level from about 130 up: at about 140 the label reads POWER LIMIT 94 %, and at 255 it reads 52 %. Level 200 is dimmed to 66 %, so the bar's upper half changes nothing on the strip. A bigger SUPPLY ([Studio 2b](02-first-start-setup.md)) gives that range back.
