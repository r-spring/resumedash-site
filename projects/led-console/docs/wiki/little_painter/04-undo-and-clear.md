# Little Painter 4: UNDO and CLEAR

| Part | Video | Length |
|---|---|---|
| 4 | [04-undo-and-clear.mp4](https://github.com/bottobot/ResumeDash/releases/download/led-console-v1.0/little_painter-04-undo-and-clear.mp4) · [captions](../../videos/little_painter/04-undo-and-clear.srt) · [script](../../videos/little_painter/04-undo-and-clear.md) | 1:41 |

UNDO (bottom left) takes back one step at a time. CLEAR (under the picture) empties the page at once, with no question asked, and can itself be undone. So a toddler pressing CLEAR is never a disaster.

## Steps
1. Draw three lines in three colours.
2. Tap UNDO. The last line, the blue one, is gone.
3. Tap UNDO again. Then the green one: each tap goes one stroke further back.
4. Tap CLEAR. A blank page. There is no "are you sure?"
5. Tap UNDO. The red line is back: CLEAR can be undone.
6. Tap UNDO once more. The red line goes too: the page is as it began.
7. Tap UNDO again. Nothing is left to take back, so nothing happens. UNDO goes back up to 15 steps; older ones are forgotten.
8. Draw a line.
9. Tap CLEAR.
10. Tap CLEAR again.
11. Tap UNDO. The page is still blank: that UNDO took back the second CLEAR.
12. Tap UNDO again. The line is back. Every CLEAR counts as a step.
13. Tap EASY. A colouring page, partly coloured in.
14. Tap CLEAR. The paint goes; the lines stay. CLEAR never removes the picture.
15. Tap UNDO. Her colouring is back.

Recap: UNDO steps back; CLEAR empties; UNDO undoes CLEAR.

## Reference

| On screen | Where | Does | Limits |
|---|---|---|---|
| UNDO | Bottom left | One step back | 15 steps per mode |
| CLEAR | Under the picture, middle | Blank page. On a colouring page the paint goes and the lines stay | undoable, no confirmation |

## Good to know
- A step is: one stroke (all fingers that were down together count as one), a CLEAR, choosing a different colouring page (not the first page chosen in that mode, because there was no page to go back to), or loading a drawing from the GALLERY (`paint.Canvas.begin`, `clear`, `new_page`, `load`).
- A CLEAR always counts as a step, even on a page that is already blank. After a stray CLEAR on a blank page, the first UNDO seems to do nothing (`paint.Canvas.clear` always calls `checkpoint`).
- On a colouring page CLEAR removes the paint and keeps the lines; UNDO brings the paint back (`paint.Canvas.clear`, `main.App.render`).
- UNDO remembers 15 steps (`paint.UNDO_MAX`); older ones are dropped silently.
- Each mode (EASY, COMPLEX, FREESTYLE) has its own picture and its own UNDO history (`main.App.canvases`).
- UNDO and CLEAR also close the picture picker when a page is chosen (`main.App._close_picker`).
- On a colouring page, UNDO and CLEAR recount which shapes are coloured in, with no ting (`main.App._recount`, `tidy.Progress.reset`).
- The history is in memory only: leaving Little Painter forgets it (`main.App.__init__`).
