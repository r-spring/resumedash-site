# Engine Bay 8: The strip zones

Video: [08-zones.mp4](https://github.com/bottobot/ResumeDash/releases/download/led-console-v1.0/engine_bay-08-zones.mp4) (1:59) · [captions](../../videos/engine_bay/08-zones.srt) · [script](../../videos/engine_bay/08-zones.md)

Sixteen small toggle switches at the bottom left of the photo, and buttons 1 to 16 under STRIP ZONES on the rail, each turn one sixteenth of the strip on or off. Zone 1 is the start of the strip, zone 16 the far end. Use them to blank the parts of a strip that are hidden or too close.

## Steps
1. Tap ZONES to see the switches closer. The amber label means the console is dimming the strip to protect the power supply.
2. Tap the first switch: zone 1, the start of the strip, goes dark.
3. Tap switch 16: zone 16 is the far end. The top row is zones 1 to 8 and the bottom row is zones 9 to 16. The ninth switch in each row does nothing.
4. The light keeps running underneath: a zone only masks it.
5. Tap zones 5 to 8 on the rail: the rail buttons are the same switches, so a quarter of the strip goes dark. Less light is drawn: 2.7 A now. Each zone is about 35 of the 565 LEDs.
6. Tap them all back on, then tap PANEL.
7. Tap SETUP.
8. Tap -100 five times, then -10 five times, then SAVE: only 15 LEDs are lit, and the last zone button on the rail shows a dot.
9. Tap that zone's button (zone 16) on the rail: it reads "Empty", because that zone has no LEDs to switch.
10. Tap SETUP, then +100 five times and +10 five times, then SAVE.
11. Tap zone 16 back on: the strip is back to 565 LEDs. Always set LED COUNT to your real strip.

Recap: each zone switch blanks one sixteenth of the strip. Use zones to blank the parts of the strip that are hidden or too close. A strip of fewer than 16 LEDs leaves some zones empty.

## Reference
| Control | Where | What it does | Default |
|---|---|---|---|
| Zone switches 1-16 | Bottom left of the photo: two rows of eight, and the photo shows a ninth, dead switch in each row | Toggle one sixteenth of the strip: zone k lights the LEDs i with i x 16 / LED COUNT = k (counting from 0). The ninth switch in each row does nothing | all on |
| Rail 1-16 | STRIP ZONES on the rail | The same 16 switches; a lit (teal) button is on | |

## Good to know
- A zone off also hides its glints (`effect.py` `compute` multiplies both by the zone mask).
- With fewer than 16 LEDs some zones have no LEDs; their rail button shows a dot and the left column reads "Empty" (`theme.py` `_value`). Tapping such a zone still clears its setting.
- With every zone off the strip is dark although MAINS is on.
- Switching off zones 5 to 8 lowers the draw to about 2.7 to 2.9 A, well under the 5.6 A limit, so the label is grey. With only zones 1 and 16 off, the draw sits at the limit and the label flickers between grey and 97 to 99 % (`theme.py` `_value`, `_dashboard`).
- Zones are saved as one number (`zones`, 0 to 65535) in `state.json`.
