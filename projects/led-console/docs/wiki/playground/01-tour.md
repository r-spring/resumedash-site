# Light Playground 1: A tour

| Part | Video | Length |
|---|---|---|
| 1 | [01-tour.mp4](https://github.com/bottobot/ResumeDash/releases/download/led-console-v1.0/playground-01-tour.mp4) · [captions](../../videos/playground/01-tour.srt) · [script](../../videos/playground/01-tour.md) | 1:10 |

Light Playground is the children's console: they pick a colour and draw on a picture of the LED strip with their fingers, and the real strip lights where they drew. This page names every part of the child page and the Grown-ups menu; the other pages go into each one.

## Steps
The thin line across the drawing well is the strip, drawn on screen, from its start (left on a straight strip) to its end.

1. Tap BLUE (bottom left). Five colours to pick from.
2. Draw along the line with one finger. Those LEDs light up blue on the strip. UNDO, START OVER and LIGHT ON are covered in video 3; EFFECTS in videos 4a to 4c.
3. Tap GROWN-UPS (top right). Grown-up settings: the strip's shape, effects, saving and brightness. The menu also has the kiosk buttons: OTHER CONSOLES, and FLIP SCREEN when Playground runs under the multi-console launcher (video 8).
4. Tap DONE. The drawing is still there, on screen and on the strip. It saves itself half a second after each stroke. Then a power cut with no warning, and power back: Playground opens with the drawing.

Recap: pick a colour, draw on the line; GROWN-UPS for settings.

## Reference

| On screen | Where | What it is for |
|---|---|---|
| Colour the light! | Top left | The page's title; "Enjoy the light!" while an effect plays. |
| Drawing well and light tube | Middle | The strip, drawn to its shape; each LED shown in the colour it is showing. Draw on it. See [video 2](02-drawing.md). |
| Pink, Orange, Yellow, Green, Blue | Bottom left | Brush colour. Pink at start. |
| Effects | Bottom middle | Ready-made moving light instead of the drawing. See [videos 4a to 4c](04-effects.md). |
| Undo, Start over | Bottom right | Take back the last stroke; clear everything. See [video 3](03-undo-start-over-light.md). |
| Grown-ups | Top right | The settings pages. See [video 5a](05-grownups-brightness.md). |
| Light on / Light off | Top right | Strip on and off; the drawing is kept. See [video 3](03-undo-start-over-light.md). |

## Good to know
- On a 300-LED strip on a 5.6 A supply, the console sends every colour at 29 % of full (`src/led_setup.py` `safe_brightness`, applied in `src/spi_led.py` `SPILED.show`).
- Nothing is written to disk while any finger is on the glass. A write happens once the glass has been quiet for 0.5 s, or 5 s after the change if touches keep coming. A stroke counts as a change only when its last painting finger lifts (`src/ui/app.py` `App._maybe_persist`, `PERSIST_QUIET_S`, `PERSIST_DEADLINE_S`; `PlaygroundUI.handle_event`, `mark_dirty` when `_painters` reaches 0). Every file is written through a temporary file, fsync, rename and a directory fsync (`src/state.py` `atomic_write_json`).
- After a power cut with no warning, Playground opens with the drawing (`App._persist_state` writes `state.json`). A stroke less than half a second old at the cut can be lost. The kiosk launcher reopens the console that was running (`multi_console/launcher.py` `Launcher.load_active`, `launcher.json`).
- None of the original controller's hidden gestures work in Playground: no corner code for LED setup, no glass easter egg (`App._child_workspace_active`).
