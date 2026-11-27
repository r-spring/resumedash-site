# Light Playground 3: Undo, Start over, Light on

| Part | Video | Length |
|---|---|---|
| 3 | [03-undo-start-over-light.mp4](https://github.com/bottobot/ResumeDash/releases/download/led-console-v1.0/playground-03-undo-start-over-light.mp4) · [captions](../../videos/playground/03-undo-start-over-light.srt) · [script](../../videos/playground/03-undo-start-over-light.md) | 1:07 |

Three buttons on the child page for fixing and pausing: Undo takes back the last stroke, Start over clears the drawing (and can itself be undone), and Light on switches the strip off without losing the picture.

## Steps
1. Tap Yellow.
2. Draw a second stroke. A yellow stroke joins the pink.
3. Tap Undo. The yellow stroke is gone; the pink stays. Undo turns grey: it goes back one step only.
4. Tap Start over. The drawing is cleared: the strip goes dark. Undo is lit again.
5. Tap Undo. The drawing comes back.
6. Tap Light on. The strip goes dark and the button reads Light off. The drawing stays on screen, in full colour.
7. Tap Green.
8. Draw while the light is off. The new stroke shows on screen only.
9. Tap Light off. All of it lights up, the new stroke too.

Recap: Undo for a slip, Start over for a fresh page, Light on for bedtime.

## Reference

| Control | Where | What it does |
|---|---|---|
| Undo | Bottom right | Puts back the drawing as it was when the last stroke began, or before the last Start over. One step; greyed out when there is nothing to undo. |
| Start over | Bottom right, far | Clears the drawing. Undo can bring it back. |
| Light on / Light off | Top right | Off: brightness 0, the strip dark, the level remembered. On: back to the remembered level. A dot shows the state: green while on, grey while off (`PlaygroundUI._button`). |

## Good to know
- Undo's snapshot is taken when a stroke starts (first finger down) and on Start over (`PlaygroundUI._snapshot`). Choosing an effect (`PlaygroundTools.action` → `PlaygroundUI.adopt_active`), Draw again (`PlaygroundUI._action('draw_again')`), loading a drawing (`PlaygroundTools.tick`, load branch → `adopt_active`) or changing the shape (`PlaygroundUI._ensure_map`) empties it.
- While the light is off the program sends black, and the screen shows the drawing from the paint buffer, "honest preview-only painting" (`PlaygroundUI.render`). Painting is allowed.
- Off is brightness 0 (`App._on_brightness_change(0)`); on goes back to the last level (`PlaygroundUI._last_brightness`, saved as `playground_brightness`). The power change is written to disk soon after (`mark_dirty`).
- A level of 0 is not kept as the level to return to. With the light on, a level of 0 (for instance, from a loaded drawing) is replaced by the remembered level (`PlaygroundUI._keep_level`, called from `adopt_active` and `tick`). The power button never remembers 0. A saved `playground_brightness` of 0 falls back to 128 at start (`PlaygroundUI.__init__`). Loading while the light is off keeps it off.
