# Light Playground

Light Playground is the children's console on the LED kiosk: pick one of five colours and draw on a picture of the strip with your fingers, and the real strip lights where you drew. A small set of grown-up pages behind a button sets the strip's shape, plays ready-made effects instead of a drawing, saves and loads drawings, and sets the brightness.

It is the original LED controller (`src/` at the repository root, `SPEC.md`, `docs/CODEBASE-MAP.md`) started with `--screen 1920x720 --playground`. The multi-console adapter `multi_console/programs/playground/__main__.py` points `src/config.STATE_DIR` at its own state folder and hands `src/main.main()` the shared screen flip (`multi_console/multi/flip.py`). With `--playground`, `App.__init__` (`src/ui/app.py`) sets the theme to `playground`, a custom theme (`src/ui/themes/playground.py`, `PlaygroundUI`) that takes over the whole screen; the grown-up pages are `src/ui/playground_tools.py` (`PlaygroundTools`). None of the brass deck, the theme switcher, the hidden corner codes or the glass easter egg is reachable while Playground is mounted (`App._child_workspace_active`).

## Videos

| Part | Topic | Video | Length | Wiki page |
|---|---|---|---|---|
| 1 | A tour of the screen | [01-tour.mp4](https://github.com/bottobot/ResumeDash/releases/download/led-console-v1.0/playground-01-tour.mp4) | 1:10 | [01-tour.md](01-tour.md) |
| 2 | Drawing with colour | [02-drawing.mp4](https://github.com/bottobot/ResumeDash/releases/download/led-console-v1.0/playground-02-drawing.mp4) | 1:17 | [02-drawing.md](02-drawing.md) |
| 3 | Undo, Start over, Light on | [03-undo-start-over-light.mp4](https://github.com/bottobot/ResumeDash/releases/download/led-console-v1.0/playground-03-undo-start-over-light.mp4) | 1:07 | [03-undo-start-over-light.md](03-undo-start-over-light.md) |
| 4a | Effects and Draw again | [04a-effects-and-draw-again.mp4](https://github.com/bottobot/ResumeDash/releases/download/led-console-v1.0/playground-04a-effects-and-draw-again.mp4) | 1:23 | [04-effects.md](04-effects.md) |
| 4b | Solid, Chase, Meteor, Sparkle | [04b-colour-effects.mp4](https://github.com/bottobot/ResumeDash/releases/download/led-console-v1.0/playground-04b-colour-effects.mp4) | 1:07 | [04-effects.md](04-effects.md) |
| 4c | Six more effects | [04c-own-colour-effects.mp4](https://github.com/bottobot/ResumeDash/releases/download/led-console-v1.0/playground-04c-own-colour-effects.mp4) | 1:58 | [04-effects.md](04-effects.md) |
| 5a | Grown-ups and Brightness | [05a-grownups-brightness.mp4](https://github.com/bottobot/ResumeDash/releases/download/led-console-v1.0/playground-05a-grownups-brightness.mp4) | 1:50 | [05-grownups-brightness.md](05-grownups-brightness.md) |
| 5b | When the strip stays dark | [05b-led-setup-missing.mp4](https://github.com/bottobot/ResumeDash/releases/download/led-console-v1.0/playground-05b-led-setup-missing.mp4) | 0:53 | [05-grownups-brightness.md](05-grownups-brightness.md) |
| 6a | Shape presets | [06a-shape-presets.mp4](https://github.com/bottobot/ResumeDash/releases/download/led-console-v1.0/playground-06a-shape-presets.mp4) | 1:51 | [06-shape-setup.md](06-shape-setup.md) |
| 6b | Drawing a shape, Reverse, Cancel | [06b-draw-a-shape.mp4](https://github.com/bottobot/ResumeDash/releases/download/led-console-v1.0/playground-06b-draw-a-shape.mp4) | 1:24 | [06-shape-setup.md](06-shape-setup.md) |
| 6c | Points and Undo shape | [06c-points.mp4](https://github.com/bottobot/ResumeDash/releases/download/led-console-v1.0/playground-06c-points.mp4) | 1:35 | [06-shape-setup.md](06-shape-setup.md) |
| 7a | Saving a drawing | [07a-save.mp4](https://github.com/bottobot/ResumeDash/releases/download/led-console-v1.0/playground-07a-save.mp4) | 1:18 | [07-save-load.md](07-save-load.md) |
| 7b | Loading and replacing | [07b-load-replace.mp4](https://github.com/bottobot/ResumeDash/releases/download/led-console-v1.0/playground-07b-load-replace.mp4) | 1:28 | [07-save-load.md](07-save-load.md) |
| 7c | Many drawings, and what a load brings back | [07c-pages-and-what-loads.mp4](https://github.com/bottobot/ResumeDash/releases/download/led-console-v1.0/playground-07c-pages-and-what-loads.mp4) | 1:12 | [07-save-load.md](07-save-load.md) |
| 8 | Flip screen and Other consoles | [08-flip-other-consoles.mp4](https://github.com/bottobot/ResumeDash/releases/download/led-console-v1.0/playground-08-flip-other-consoles.mp4) | 0:53 | [08-flip-other-consoles.md](08-flip-other-consoles.md) |

## Inventory

Everything below was read from the source (`src/ui/themes/playground.py`, `src/ui/playground_tools.py`, `src/ui/app.py`, `src/effects/`, `src/shape_map.py`, `src/led_setup.py`, `src/spi_led.py`).

### The child page ("Colour the light!")

| Control | Where | What it does |
|---|---|---|
| Drawing well | the big dark panel in the middle | Holds a picture of the light tube: the strip's shape, scaled to fit, each LED drawn in the colour it is showing (or a faint blue-grey when dark). Touching on or near the tube paints the LEDs under the finger in the picked colour. |
| Pink, Orange, Yellow, Green, Blue | bottom left | Pick the brush colour. The picked one has a white frame and a tick. Pink is picked at start. |
| Effects | bottom middle | Opens a list of ten effects over the drawing well (the same list as Grown-ups > Effects). Tapping Effects again closes it. Choosing one switches to the effect view. |
| Undo | bottom right | Puts the drawing back as it was before the last stroke or the last Start over. One step only; greyed out when there is nothing to undo. |
| Start over | bottom right | Clears the drawing (the strip goes dark). Undo can bring it back. |
| Grown-ups | top right | Opens the grown-up pages. |
| Light on / Light off | top right | Switches the strip off and on. The drawing is kept while off, and can still be drawn on (the screen shows it; the strip stays dark). A dot shows the state: green while on, grey while off. |
| hint | bottom left of the well | "Two fingers can paint together"; "Light is off · your drawing is kept" while off. |

Gestures and limits:
- One or two fingers paint at once; a third finger is ignored for its whole touch (`PlaygroundUI.handle_event`, `self._painters < 2`). At most ten fingers are tracked. The videos show one finger only.
- The brush has a radius of 42 px, scaled by `unit`, and never below 32 px (`PlaygroundUI._ensure_map`, `radius_px = max(32, round(42 * unit))`). On a straight line of 300 LEDs it paints about 15 LEDs at a touch. Its edge is soft, so a colour painted over another blends with it at the edges.
- A stroke that leaves the well lifts the brush; coming back in starts a fresh stroke (`_stamp`).
- Painted light stays: it never fades (`PaintOnTouchEffect.locked`).
- The drawing is saved by itself: nothing is written while a finger is on the glass. A write comes once the glass has been quiet for 0.5 s, or 5 s after a change if touches keep coming (`src/ui/app.py` `App._maybe_persist`, `PERSIST_QUIET_S`, `PERSIST_DEADLINE_S`). It is back after a restart.

### The effect view ("Enjoy the light!")

After an effect is chosen the colour buttons, Undo and Start over go away. What stays: Draw again, Effects, Grown-ups, Light on. The tube shows the effect moving.

| Control | What it does |
|---|---|
| Draw again | Back to the child page with the drawing as it was before the effect. Undo is cleared. The drawing is kept in `settings.json` (`playground_paint`) while an effect plays, and comes back after a restart (`PlaygroundUI.adopt_active`; restored in `PlaygroundUI.__init__` when `playground_view` is `animate`). |
| Effects | The effect list again. |

While an effect plays, the grey line in the well reads "Your drawing is kept for later" (`PlaygroundUI._build_chrome`, `kept_hint`).

### The ten effects (`src/ui/playground_tools.py`, `EFFECTS`; each effect's defaults in `src/effects/`)

| Button | Effect | What the strip does (defaults) | Uses the picked colour |
|---|---|---|---|
| Solid | `solid` | the whole strip one steady colour | yes |
| Gradient | `gradient` | red-pink to yellow to blue along the strip, still | no |
| Rainbow | `rainbow` | one rainbow along the strip, scrolling | no |
| Chase | `chase` | a block of colour 12 % of the strip long runs along it and wraps round, once every 2.5 s | yes |
| Sparkle | `sparkle` | single LEDs flash and fade at random | yes |
| Meteor | `meteor` | a bright head with a fading tail runs along the strip | yes |
| Fire | `fire` | flickering red, orange and yellow, hotter towards the far end | no |
| Rings | `radial_wave` | colour rings move outward from the middle of the drawing area (the fixed point (0.5, 0.5)), not the middle of the shape | no |
| Wave | `linear_wave` | colour bands sweep across the shape from left to right | no |
| Plasma | `plasma` | warm blobs of colour drift slowly | no |

Rings, Wave and Plasma use the strip's shape (where each LED is); the others follow the LED order only.

### Grown-ups (`PlaygroundTools`)

Every grown-up page has, top right, a back button (Done on the menu; Back, or Cancel on Shape setup and on the naming page) and Light on / Light off. The Light on / Light off button has the child page's green fill and green dot while the light is on, and a grey dot while it is off (`PlaygroundTools._redraw`, `lit`).

| Page | Controls | What they do |
|---|---|---|
| Grown-ups (menu) | Shape setup, Effects, Save / Load, Brightness, Other consoles, Flip screen, Done | Done returns to the child page. |
| Shape setup | Draw, Points, Presets, Reverse, Undo shape, Use shape, Cancel, the drawing area | Edits a draft of the strip's path; nothing changes on the strip until Use shape. Draw: drag one finger to draw a path ("Draw a line, not just a tap" for a tap). Points: dots along the path; tap empty space to add one at the end (64 at most), drag a dot to move it. Reverse swaps START and END. Undo shape takes back the last change (one step). Use shape saves the path (as the shape named "Playground") and makes it the strip's shape. Cancel throws the draft away. |
| Choose a shape | Line, Circle, Ellipse, Spiral, Wave, Zig-zag, S-curve, Back | Replaces the draft with a preset and returns to Shape setup. |
| Choose an effect | the ten effects, Back | Same as the child Effects list; the status line says "Effect selected. Done returns to the light preview." The current effect has a white frame. |
| Brightness | slider, Dimmer, Brighter, Back | Sets the strip's brightness: level 5 to 255, shown as 2 % to 100 %; default 150 (59 %). Dimmer and Brighter step 10 %. While the light is off the new level is kept for when it comes on. |
| Saved drawings | up to six cards per page with a picture, Previous, Next, Save new, Load selected, Back | Tap a card to select it, then Load selected. "Choose a saved drawing first" without a selection. No delete. |
| Save your drawing | name box, on-screen keys (the 26 capitals in QWERTY rows, and Space), Backspace, Save, Cancel | "My drawing" is offered; the first letter replaces it. 32 characters at most, spaces included. An empty name is refused ("Give your drawing a name first."). A name in use opens the next page. |
| Replace saved drawing? | Replace saved scene, Change name, Back | Overwrite the old drawing, or go back to the keyboard. Back returns to Saved drawings and saves nothing. |
| Other consoles | | Leaves Playground for the console picker (exit code 42 to the launcher). |
| Flip screen | | Turns the whole screen upside down, touch included, for a panel mounted the other way; shared by every console and kept after a restart (`multi_console/multi/flip.py`). |

### Limits and refusals

| What | Where it comes from |
|---|---|
| Brightness 5..255 (2 %..100 %), steps of 25.5 | `PlaygroundTools._brightness`, `action` |
| The supply cap: every byte sent to the strip is scaled to `safe_brightness(count, supply)`; 300 LEDs on 5.6 A gives 74 of 255 (29 %) | `src/led_setup.py` `safe_brightness`, `src/spi_led.py` `SPILED.show` |
| 64 points at most on a path | `PlaygroundTools.handle_event` |
| A tap is not a path | `PlaygroundTools.handle_event` ("Draw a line, not just a tap.") |
| 32 characters in a name, spaces included; on-screen keys: the 26 capitals and Space | `PlaygroundTools.action`, `show('save')` |
| Load needs a selection | `PlaygroundTools.action('load')` |
| Two painting fingers, ten tracked | `PlaygroundUI.handle_event` |
| No LED setup on the glass: the LED setup corner code is not fed while Playground is mounted, and `ledctl setup` writes a different folder. With nothing set, Playground assumes 2709 LEDs on 500 mA, which caps every byte to 0, so the strip stays dark until its `settings.json` is edited. Grown-ups shows an orange notice, and the Brightness page shows the same sentence in place of its usual note | `App._handle_events`; `led_setup.resolve`, `safe_brightness`; `src/ui/playground_tools.py` `UNTOLD`, `PlaygroundTools.__init__` via `led_setup.missing`, `_redraw` |
| On the very first start (no `state.json` yet) a 4.5 s self-test runs before the page appears: a white dot sweeps the strip, then red-green-blue, then half white | `App.run`, `App._run_self_test` |
