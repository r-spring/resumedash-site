# Light Playground 8: Flip screen and Other consoles

| Part | Video | Length |
|---|---|---|
| 8 | [08-flip-other-consoles.mp4](https://github.com/bottobot/ResumeDash/releases/download/led-console-v1.0/playground-08-flip-other-consoles.mp4) · [captions](../../videos/playground/08-flip-other-consoles.srt) · [script](../../videos/playground/08-flip-other-consoles.md) | 0:53 |

Two Grown-ups buttons look after the kiosk rather than the light: Flip screen turns the picture upside down for a panel mounted the other way, and Other consoles leaves Playground for the kiosk's list of consoles.

## Steps
1. Tap Grown-ups.
2. Tap Flip screen. The whole picture turns upside down, and touch turns with it. The Flip screen button is now on the top edge, right of centre.
3. Tap Flip screen again. Upright again.
4. Tap Other consoles. Playground saves and closes, and the strip goes dark. The kiosk opens the console list.
5. Tap PLAYGROUND in the console list. Playground opens again, with the drawing.

Recap: Flip screen turns the picture; Other consoles opens the console list.

## Reference

| Control | Where | What it does |
|---|---|---|
| Flip screen | Grown-ups, bottom row | Turns the screen 180 degrees, touch included, for a panel mounted the other way up. Shown when Playground runs under the multi-console adapter, which always passes a screen flip (`multi_console/programs/playground/__main__.py`, `PlaygroundTools.show`). |
| Other consoles | Grown-ups, bottom left (top-right corner when the screen is flipped) | Ends Playground with exit code 42; the launcher then runs the console picker. It is the only way out of Playground on the glass, so children cannot leave by accident. |

## Good to know
- The flip is one setting shared by every console (`display.json` beside the consoles' state folders, `multi_console/multi/flip.py` `Flip.toggle`, written atomically), and it is kept after a restart. Playground draws upright, and the flip turns the finished frame (`Flip.present`) and mirrors every touch (`Flip.event`).
- Other consoles is the only way out of Playground on the glass: the child page has none (`PlaygroundUI._action('consoles')` sets `_multi_picker_requested`; `App.run` returns 42). On leaving, `App.run` saves the state and stops the LED worker, which sends a black frame. The console list is the kiosk's picker (`multi_console/programs/picker`).
- Playground dims its frame by the System menu's SCREEN BRIGHTNESS setting (`multi_console/programs/playground/__main__.py`, `multi.dim.Dimmer`).
- Outside the launcher (no `MULTI_PROGRAM=playground`) the same button switches the original controller to its "minimal" theme instead.
