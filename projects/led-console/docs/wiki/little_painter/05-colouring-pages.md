# Little Painter 5: Colouring pages

| Part | Video | Length |
|---|---|---|
| 5a Colouring pages | [05a-colouring-pages.mp4](https://github.com/bottobot/ResumeDash/releases/download/led-console-v1.0/little_painter-05a-colouring-pages.mp4) · [captions](../../videos/little_painter/05a-colouring-pages.srt) · [script](../../videos/little_painter/05a-colouring-pages.md) | 1:45 |
| 5b Colouring a page to the end | [05b-finishing-a-page.mp4](https://github.com/bottobot/ResumeDash/releases/download/led-console-v1.0/little_painter-05b-finishing-a-page.mp4) · [captions](../../videos/little_painter/05b-finishing-a-page.srt) · [script](../../videos/little_painter/05b-finishing-a-page.md) | 1:31 |
| 5c DONE! early, and how the tidy works | [05c-done-early-and-tidying.mp4](https://github.com/bottobot/ResumeDash/releases/download/led-console-v1.0/little_painter-05c-done-early-and-tidying.mp4) · [captions](../../videos/little_painter/05c-done-early-and-tidying.srt) · [script](../../videos/little_painter/05c-done-early-and-tidying.md) | 1:44 |

EASY and COMPLEX are colouring pages: nine pictures (crystals, mandala, pattern, butterfly, fish, owl, turtle, garden, mountains), each drawn in two levels. EASY has a few big shapes in thick lines; COMPLEX has more, smaller shapes in thinner lines. The lines always stay on top of the paint. Colouring every shape starts a show by itself; DONE! starts it at any time.

## Steps

### 5a: Colouring pages
1. Tap EASY. The first time, the picture picker opens: nine pictures.
2. Tap PICTURES. No picture is chosen yet, so the picker stays open. EASY has a few big shapes in thick lines, for small hands.
3. Tap the owl.
4. Tap orange.
5. Colour the owl's tummy, over the lines. Half a shape painted: a sparkle and a ting sound. It counts as coloured in.
6. Colour the rest of it, over the lines. Paint goes under the lines: they always stay on top.
7. Tap ERASER.
8. Rub across the owl. The ERASER takes paint away, never the lines.
9. Tap the round brush.
10. Tap COMPLEX. The same nine pictures, with more and smaller shapes.
11. Tap the owl. Thinner lines and small parts: for an older or steadier hand.
12. Tap EASY. Her EASY owl is still there: each mode keeps its own picture.
13. Tap PICTURES. The picture she is on has an orange edge.
14. Tap the turtle. A fresh turtle. The owl and its paint are put aside.
15. Tap PICTURES.
16. Tap UNDO. UNDO closes the picker and brings the owl back, with her paint.
17. Tap PICTURES.
18. Tap PICTURES again. The picker closes with no change: still her owl.

Recap: EASY or COMPLEX, pick a picture, colour it in.

### 5b: Colouring a page to the end
1. Tap orange.
2. Colour the body. About half painted counts: a sparkle and a ting sound. Each ting is one note higher: eight notes, then round again.
3. Colour the other shapes. When the last shape is coloured in, it sparkles and tings like the others. 0.8 s later a tune plays and the show starts. Her colouring snaps neat, then the movie plays: the fish swims off, leaving a trail in her colours. The show ends on the neat picture, each shape filled whole in her main colour.
4. Tap MOVIE. The movie plays again, from the start.
5. Tap AGAIN. The whole show plays again. A tap on the picture during the snap skips to the neat end.
6. Tap the picture at once. The snap is skipped: the movie starts at once.
7. Tap BACK. Her own colouring is back, as she left it: the neat version is not kept.

Recap: colour every shape; the show runs by itself.

### 5c: DONE! early, and how the tidy works
1. Tap pink.
2. Colour one wing. Sparkle and ting: that wing counts as coloured in.
3. Finish colouring it.
4. Tap blue.
5. Paint about a third of the next wing.
6. Scribble a little across a line. Now there are one full wing, a third of one, and a scribble.
7. Tap DONE! The tidy runs: each shape fills whole or goes back to white, and then the movie plays in her colours. A shape a quarter painted or more fills whole, in her main colour. Less than that goes white: the scribble on this wing is gone. But it covered most of the small circle, so that circle filled. Paint outside the lines goes white too, because the background needs half. Untouched shapes stay white. No tune plays for an early DONE!: the tune is for a page coloured to the end.
8. Tap EASY. A mode button leaves the show too, like BACK: her colouring is back.
9. Tap PICTURES.
10. Tap DONE! Over the picker, DONE! finishes the picture under it: the picker closes and the show starts.
11. Tap BACK.
12. Tap CLEAR.
13. Tap DONE! On a blank page there is no show: the frame round the picture lights orange for 0.6 s.

Recap: DONE! tidies what is there, then plays the movie.

## Reference

| On screen | Where | Does |
|---|---|---|
| EASY, COMPLEX | Top row | Colouring pages, two levels of the same nine pictures |
| Picture picker | Over the picture | Tap a picture to colour it; the current one is edged orange |
| PICTURES | Under the picture, right | Open or close the picker. With no page chosen, it stays open |
| DONE! | Bottom right | The show, from whatever is painted. On a blank page the frame lights and no show starts. Over the picker it finishes the painted page under it |
| BACK | Show, bottom left | Back to painting |
| AGAIN | Show, bottom middle | The snap and the movie again |
| MOVIE | Show, right | The movie again |

| Rule | Value | Source |
|---|---|---|
| A shape is "coloured in" (sparkle, ting, counts to the finish) | half of it painted, any colour | `tidy.COMPLETE_SHARE` |
| Shapes that never count to the finish | under 300 px, or touching the page edge (the background) | `tidy.MIN_TRACKED`, `tidy.Regions.open` |
| The tidy fills a shape | a quarter of it painted; the background needs half | `tidy.MIN_SHARE`, `tidy.OPEN_SHARE` |
| Fill colour | the colour she used most in that shape | `tidy.Regions.colours` |
| Finish delay | 0.8 s; the page takes no paint meanwhile | `main.FINISH_DELAY`, `App._down` |
| Snap | 1.2 s, middle out | `show.SECONDS`, `show.Show` |
| Movie | 6 s at 12 fps, every page and level | `clips/<page>-<level>.npz`, `movie.Movie` |

## Good to know
- The show changes nothing: BACK shows her own colouring, scribbles and all. The neat picture is not kept (`main.App.leave_show`, `show.Show` works on a copy).
- Only the automatic finish plays the tune; DONE! tapped by hand plays none (`main.App._paint_tick` calls `sounds.tada()` before `finish()`; `finish()` itself does not). The tune comes 0.8 s after the last shape is coloured in (`main.App._paint_tick`: `_finish_at = now + FINISH_DELAY`).
- The movies are clips shipped with the program; each region of the clip takes her colour for the matching shape. A clip that no longer fits its page (match score, IoU, below 0.5) is refused, and MOVIE is greyed (`movie.MATCH`, `movie.load`). There are 18 clips, 6 s each at 12 fps (`clips/*.npz`).
- The ting notes restart at the second note up when a different page is chosen. Switching mode, UNDO and CLEAR do not reset them. They wrap every eight notes (`main.App.choose_page` sets `self._steps = 0`; `sound.Sounds.ting`, `step % len(self._tings)`).
- After the automatic finish, painting more on the same page does not start the show again; DONE! does. If erasing takes a shape below half and it is coloured in again, the page completes again and the show starts by itself (`App._paint_tick`: `if p.complete and not was`; `tidy.Progress.update`).
- A tap on the picture during the snap skips to the neat end, and the movie starts (`main.App._show_tap`: `self.show.finish()` when `playing == 'show'`; `App._tick` autoplays the movie).
- A mode button leaves the show, like BACK (`App._show_tap` calls `leave_show`, then `set_mode`).
- DONE! over the open picker finishes the painted page under it: the picker closes and the show starts (`App._tap`, the DONE! branch; `App.finish` sets `picking = False`).
- DONE! on a blank page does not start a show. The frame round the picture lights orange for 0.6 s (`App.finish` calls `App._nudge`; `NUDGE_SHOW` = 0.6; `App._draw_chrome` draws the lit frame, 8 px, `ui.SELECT`).
- PICTURES with no page chosen keeps the picker open (`main.App._tap`: `self.picking = not self.picking or self.canvas.page is None`).
- UNDO with the picker open closes it and takes back the last step, so the page change is undone and the owl comes back (`App._tap`, UNDO branch calls `_close_picker`; `paint.Canvas.new_page` checkpoints).
- Each mode keeps one picture: choosing a new page puts the old one aside (UNDO brings it back, within 15 steps) (`paint.Canvas.new_page`).
- Region maps are worked out the first time a page is chosen in that mode, and kept in `regions/` in the state folder (`App.choose_page` -> `App._recount` -> `App.progress` -> `tidy.regions`).
