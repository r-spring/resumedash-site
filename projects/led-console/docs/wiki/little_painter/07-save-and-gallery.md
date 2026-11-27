# Little Painter 7: SAVE and the GALLERY

| Part | Video | Length |
|---|---|---|
| 7a SAVE and the GALLERY | [07a-save-and-gallery.mp4](https://github.com/bottobot/ResumeDash/releases/download/led-console-v1.0/little_painter-07a-save-and-gallery.mp4) · [captions](../../videos/little_painter/07a-save-and-gallery.srt) · [script](../../videos/little_painter/07a-save-and-gallery.md) | 1:48 |
| 7b Scrolling and deleting | [07b-scroll-and-delete.mp4](https://github.com/bottobot/ResumeDash/releases/download/led-console-v1.0/little_painter-07b-scroll-and-delete.mp4) · [captions](../../videos/little_painter/07b-scroll-and-delete.srt) · [script](../../videos/little_painter/07b-scroll-and-delete.md) | 1:13 |

SAVE keeps a FREESTYLE drawing on the kiosk; GALLERY shows every kept drawing over the picture, and a tap opens one again. Each kept drawing has a bin that deletes it on a second tap. Only FREESTYLE has SAVE and GALLERY: colouring pages are not kept.

## Steps

### 7a: SAVE and the GALLERY
1. Tap GALLERY. Nothing is kept yet, and the page says what to do.
2. Tap GALLERY again to close it.
3. Tap yellow.
4. Draw a sun.
5. Tap SAVE. SAVED! and a tune. SAVED! shows for a moment; the tune means a new drawing is kept.
6. Tap SAVE again. SAVED! again, no tune. Nothing new is there to keep: the same picture is kept once.
7. Tap CLEAR.
8. Tap SAVE. On a blank page the frame lights, and nothing is kept.
9. Tap blue.
10. Draw a wave.
11. Tap SAVE. SAVED! and the tune. A second drawing is kept.
12. Tap GALLERY. Both drawings, the newest first.
13. Tap the sun. The sun replaces the page, ready to add to.
14. Tap SAVE. SAVED!, but no tune. No new copy: the sun is kept already.
15. Tap UNDO. It puts back the page that was there: the wave.
16. Tap GALLERY. Still two drawings: nothing new was kept.
17. Tap EASY. A mode button closes the gallery and changes the mode. Colouring pages have PICTURES where SAVE was: no SAVE, no GALLERY.

Recap: SAVE keeps it; GALLERY, then a tap, opens it.

### 7b: Scrolling and deleting
1. Tap GALLERY. Eleven drawings: a bar at the side shows there are more below.
2. Drag up. At the end is the oldest drawing.
3. Drag down.
4. Tap the bin on the newest drawing. The bin turns red and waits for a second tap.
5. Tap the bin on the next drawing. Now that one waits instead; the first is back to normal.
6. Tap the drawing beside it. Never mind: nothing is deleted and nothing is opened.
7. Tap the bin on the newest drawing.
8. Tap it again. Deleted: the others move up to fill the gap. The file is not destroyed: it moves to the saved/deleted folder on the kiosk.
9. Tap between two drawings. The gallery stays open.
10. Tap CLEAR. The gallery closes, and nothing else happens: her green ring is safe.

Recap: drag to scroll; the bin deletes on its second tap.

## Reference

| On screen | Where | Does |
|---|---|---|
| SAVE / SAVED! | Under the picture, right (FREESTYLE) | Keep the drawing as a PNG |
| GALLERY | Under the picture, left (FREESTYLE) | Open or close the gallery |
| A kept drawing | Gallery | Tap: open it in FREESTYLE. Drag: scroll |
| Bin | Top right corner of each kept drawing | First tap arms it (red); second tap deletes. Tapping another bin arms that one instead |
| Scroll bar | Right edge of the gallery | Shows where the view is; not touchable on its own |

## Good to know
- Files: `~/.config/multi_console/little_painter/saved/YYYYMMDD-HHMMSS.png` on the kiosk (a `-2`, `-3` ... suffix if two land in the same second). Written to a temporary file, flushed to the SD card, then renamed, so a power cut never leaves half a file (`main.App.save`).
- "The same picture" is judged by the exact pixels: one more dot makes it a new drawing (`App.save`, a SHA-256 of the picture).
- SAVE straight after opening a kept drawing says SAVED! but keeps no copy and plays no tune, and the gallery is unchanged (`App._load_at` sets `_saved_digest`; `App.save` returns before writing). After a delete, the same picture can be saved again (`App._delete_saved`).
- Deleting moves the file to `saved/deleted/`; nothing is ever destroyed, and that folder is never emptied (`App._delete_saved`).
- The gallery is newest first by file time (`App.saved_files`). Three drawings across, three rows in view. 18 px or more of up-down movement scrolls instead of tapping (`ui.DRAG_SLOP`, `App._gallery_drag`: `abs(dy) < DRAG_SLOP` stays a tap).
- With one bin armed, a tap on another bin arms that one instead, and the first goes back to normal. Any other tap in the gallery cancels and does nothing else. A drag to scroll does not cancel (`App._load_at`, `App._gallery_drag`).
- While the gallery is open, a tool button tapped only closes it: CLEAR does not clear the page, and UNDO does not undo. A mode button closes the gallery and changes mode (`App._tap`; `App.set_mode` sets `gallery = None`).
- Thumbnails stay in memory until Little Painter exits (`App._thumb`).
- Changing mode closes the gallery (`App.set_mode`).
