# Light Playground 5: Grown-ups and Brightness

| Part | Video | Length |
|---|---|---|
| 5a Grown-ups and Brightness | [05a-grownups-brightness.mp4](https://github.com/bottobot/ResumeDash/releases/download/led-console-v1.0/playground-05a-grownups-brightness.mp4) · [captions](../../videos/playground/05a-grownups-brightness.srt) · [script](../../videos/playground/05a-grownups-brightness.md) | 1:50 |
| 5b When the strip stays dark | [05b-led-setup-missing.mp4](https://github.com/bottobot/ResumeDash/releases/download/led-console-v1.0/playground-05b-led-setup-missing.mp4) · [captions](../../videos/playground/05b-led-setup-missing.srt) · [script](../../videos/playground/05b-led-setup-missing.md) | 0:53 |

Grown-ups keeps the settings off the child page: Shape setup, Effects, Save / Load, Brightness, Other consoles and Flip screen. Brightness sets how bright the strip is, from almost dark to full, and remembers the level while the light is off.

## Steps

### 5a: Grown-ups and Brightness
1. Tap Grown-ups. Four settings pages and two kiosk buttons.
2. Tap Brightness. It is set to 59 %. The supply cap holds every colour to 29 % of full on a 300-LED strip on 5.6 A. The two multiply: 59 % of 29 % is about 17 % of full.
3. Drag the yellow knob to the left end. The strip dims as you drag. 2 % is the lowest: 2 % of the 29 % cap leaves the strip barely lit.
4. Tap Brighter three times. Each tap adds 10 %.
5. Drag the knob to the right end. Full brightness: 100 %. The supply cap still applies: 100 % here sends 29 %.
6. Tap Light on. Light on works here too: the strip goes dark.
7. Tap Dimmer twice. Light off: the new level waits, and the strip stays dark.
8. Tap Light off. The strip comes on again, at 80 %.
9. Tap Back.
10. Tap Effects. The same ten effects as on the child page, in rows of four.
11. Tap Rainbow. It plays at once, with a white frame round it. The status reads "Effect selected. Done returns to the light preview."
12. Tap Back.
13. Tap Done. The child page plays the rainbow, at the new 80 %.

Recap: Brightness times the supply cap; Light on and Effects work here too.

### 5b: When the strip stays dark
This part assumes a fresh install: Playground has no LED count and no supply set.

1. Draw along the line. Pink shows on the screen, but the strip stays dark: every byte sent is 0.
2. Tap Grown-ups. An orange line says: "LED count and power supply are not set for Playground, so the strip stays dark."
3. Tap Brightness. The Brightness page shows the same sentence in place of its usual note.
4. Drag the knob to the right end. 100 %, and still dark: brightness cannot fix it.

Playground has no screen to set the LED count and the supply. The remedy today is editing Playground's `settings.json` (`led_count`, `psu_ma`).

Recap: a dark strip and the orange line mean the LED setup is missing.

## Reference

| Control | What it does | Range / default |
|---|---|---|
| Slider | Sets the level from where the finger is along it | 5 to 255 (shown 2 % to 100 %); default 150 (59 %) |
| Dimmer / Brighter | 25.5 down / up (10 %) | stops at 5 and 255 |
| Percentage | The level as level / 255, shown on screen as, for example, `59%` (`PlaygroundTools._redraw`) | |
| Note under the slider | "The power limit is always applied automatically." or, while off, "Changing brightness keeps the light off until you turn it on." With no LED setup, the sentence in part 5b replaces this note | |
| Back | To the Grown-ups menu | |

## Good to know
- The level is the console's master brightness: every colour is multiplied by level / 255 (`src/frame_compute.py` `FrameCompute.compute`). The strip then gets the supply cap on top: `src/spi_led.py` `SPILED.show` scales every byte by `led_setup.safe_brightness(300, 5600)`, which is 74, so on 300 LEDs and 5.6 A every byte is scaled to 74 / 255 (29 %).
- So at 59 %, the two multiply to about 17 % of full: 59 % of the 29 % cap.
- At the low end the two multiply to almost nothing: at 2 % (level 5) the bytes sent are 0 or 1, because `SPILED.show` rounds down.
- While the light is off, the slider and buttons change only the remembered level (`PlaygroundTools._brightness`, `playground_brightness`). Light on uses it.
- The level is saved with the drawing (deferred write, `App.mark_dirty`) and inside every saved drawing ([video 7](07-save-load.md)).
- With nothing set, `led_setup.resolve` assumes 2709 LEDs (`UNTOLD_COUNT`, the kiosk's SPI ceiling) on 500 mA (`UNTOLD_PSU_MA`). `safe_brightness(2709, 500)` is 0, so every byte is sent as 0 and the strip stays dark (`src/led_setup.py`).
- The Grown-ups menu shows, in orange, "LED count and power supply are not set for Playground, so the strip stays dark." The Brightness page shows the same sentence in place of its usual note (`src/ui/playground_tools.py` `UNTOLD`, `PlaygroundTools.__init__` via `led_setup.missing`, `_redraw`).