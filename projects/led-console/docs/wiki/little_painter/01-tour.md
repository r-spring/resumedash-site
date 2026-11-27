# Little Painter 1: A tour

| Part | Video | Length |
|---|---|---|
| 1 | [01-tour.mp4](https://github.com/bottobot/ResumeDash/releases/download/led-console-v1.0/little_painter-01-tour.mp4) · [captions](../../videos/little_painter/01-tour.srt) · [script](../../videos/little_painter/01-tour.md) | 1:43 |

Little Painter is drawing and colouring for a young child, on the touch screen alone. There are three modes: FREESTYLE (a blank page), and EASY and COMPLEX (colouring pages). FREESTYLE is open when Little Painter starts. Every mode ends with DONE!, which plays a short show of her picture. The LED strip stays dark the whole time.

## Steps
1. Draw on the page with a finger. The four brushes, the ERASER and the size are on the left.
2. Tap blue on the wheel (right). The round, crayon and spray icons and the size knob turn blue, so the next stroke is blue. The rainbow icon stays a rainbow. The bar under the wheel makes the colour darker (left) or lighter (right).
3. Draw again. UNDO (bottom left) takes back the last stroke. CLEAR (under the picture, in the middle) empties the page. SAVE keeps a drawing; GALLERY shows the kept ones.
4. Tap DONE! (bottom right). Her drawing puffs up like a balloon and rocks. BACK returns to the drawing, unchanged.
5. Tap BACK.
6. Tap EASY. EASY and COMPLEX are colouring pages, nine pictures each.
7. Tap the fish. It is still blue: the brush, size and colour come along to every mode.
8. Tap orange.
9. Colour the fish's body. When about half a shape is painted, it sparkles and a ting sounds; it counts as coloured in. The lines stay on top: paint never covers them. PICTURES (under the picture, right) opens the picker again. The volume slider (top) sets how loud the sounds are. CONSOLES (top right) leaves for the list of consoles. Four quick taps on the title (top left) open the system menu.

Recap: pick a mode, paint, tap DONE! for the show.

## Reference

| On screen | Where | Does | Video |
|---|---|---|---|
| EASY, COMPLEX, FREESTYLE | Top row | Choose the mode; each keeps its own picture. The brush, size and colour come along | 5a |
| Volume slider | Top | How loud the sounds are | 8 |
| CONSOLES | Top right | Leave Little Painter for the list of consoles | 8 |
| Title "Little Painter" | Top left | Four quick taps: system menu | 8 |
| Four brushes, ERASER, size slider | Left | What the paint looks like and how thick | 2 |
| UNDO | Bottom left | Step back | 4 |
| CLEAR | Under the picture, in the middle | Empty the page | 4 |
| Colour wheel, shade bar | Right | The colour | 3 |
| PICTURES | Under the picture, right (EASY, COMPLEX) | The picture picker | 5a |
| SAVE, GALLERY | Under the picture (FREESTYLE) | Keep drawings; open kept ones | 7a, 7b |
| DONE! | Bottom right | The show | 5b, 5c, 6 |

## Good to know
- Little Painter drives no LEDs. The launcher blanks the strip between programs (`multi_console/launcher.py`, `blank.blank_strip`), and nothing in `programs/little_painter/` writes to the strip.
- The top-left 220 px square holds only the title, so a child's quick taps on a tool can never add up to the system-menu code (`ui.py` module note, `multi/corner_code.py`).
- Tools act the moment a finger lands (`main.App._tap`), with these exceptions. CONSOLES acts on release, and only if the press began on it (`multi/switch_button.SwitchButton.release`, `main.App.pointer`). Taps on gallery pictures and bins are also decided on lift, so a drag there scrolls (`App._down`, gallery branch). The volume slider saves its level and plays its ting when let go (`main.App.pointer`).
- Shapes under 300 px and the open background never sparkle (`tidy.COMPLETE_SHARE` 0.5, `tidy.MIN_TRACKED` 300, `tidy.Progress.__init__`, `tracked`).
- The pictures on the pages are kept only while Little Painter runs. Leaving it loses them. Only SAVEd FREESTYLE drawings and the volume are kept (see video 8) (`main.App.__init__`, `App.saved_files`).
