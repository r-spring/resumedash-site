# Little Painter

Drawing and colouring for a young child, on the kiosk's 1920x720 touch screen. It is one of the consoles in the console picker. Source: `multi_console/programs/little_painter/`.

Little Painter **drives no LEDs**. The launcher blanks the strip between programs (`multi_console/launcher.py`, `blank.blank_strip`), and Little Painter sends nothing to it, so the strip stays dark the whole time. In the videos the LED STRIP band is black and its label says so.

The videos are silent. Where Little Painter plays a sound, a caption names it.

## Videos

| Part | Video | Wiki page | Length |
|---|---|---|---|
| 1 | A tour | [01-tour.md](01-tour.md) | 1:43 |
| 2 | Brushes, size and the ERASER | [02-brushes-size-eraser.md](02-brushes-size-eraser.md) | 2:03 |
| 3 | Choosing colours | [03-colours.md](03-colours.md) | 1:50 |
| 4 | UNDO and CLEAR | [04-undo-and-clear.md](04-undo-and-clear.md) | 1:41 |
| 5a | Colouring pages | [05-colouring-pages.md](05-colouring-pages.md) | 1:45 |
| 5b | Colouring a page to the end | [05-colouring-pages.md](05-colouring-pages.md) | 1:31 |
| 5c | DONE! early, and how the tidy works | [05-colouring-pages.md](05-colouring-pages.md) | 1:44 |
| 6 | The balloon and the 3D model | [06-balloon-and-3d.md](06-balloon-and-3d.md) | 1:58 |
| 7a | SAVE and the GALLERY | [07-save-and-gallery.md](07-save-and-gallery.md) | 1:48 |
| 7b | Scrolling and deleting | [07-save-and-gallery.md](07-save-and-gallery.md) | 1:13 |
| 8 | Sound, and leaving | [08-sound-and-leaving.md](08-sound-and-leaving.md) | 2:06 |

The videos are in `docs/videos/little_painter/`. Each has an `.srt` of its captions and an `.md` of its script.

## Inventory

Everything below is from the source (file and function named). Coordinates are on the 1920x720 screen.

### Screens

| Screen | When | What it shows | Source |
|---|---|---|---|
| Painting | Always, unless one of the below covers the picture | Title (top left), mode buttons, volume, CONSOLES; brushes, ERASER, size slider, UNDO on the left; the picture (1280x500 at x 240, y 120); colour wheel, shade bar, DONE! on the right; CLEAR, and PICTURES (EASY, COMPLEX) or GALLERY and SAVE (FREESTYLE) under the picture | `main.App._draw_chrome`, `ui.py` |
| Picture picker | EASY or COMPLEX with no page chosen yet, or PICTURES tapped | 3x3 grid of the nine pages over the picture; the current page has an orange edge | `main.App._picker_surface` |
| Gallery | GALLERY tapped (FREESTYLE only) | Kept drawings over the picture, newest first, three across, a bin on each; a scroll bar when more than nine | `main.App._draw_gallery` |
| Empty gallery | GALLERY with nothing kept | "Nothing saved yet: draw, then tap SAVE" | `main.App._draw_gallery` |
| The show (colouring page) | DONE!, or the last shape coloured in | Her colouring snaps neat (1.2 s), then the page's movie (6 s), then the neat picture. Buttons: BACK, AGAIN, MOVIE; the tools are hidden | `main.App.finish`, `show.Show`, `movie.Movie` |
| The show (FREESTYLE) | DONE! in FREESTYLE | The balloon (puffs 0.9 s, rocks to 6 s, rests). Buttons: BACK, AGAIN, BALLOON, 3D | `balloon.Balloon`, `teddy.Teddy` |

### Controls

| Control (`hit()` name) | Where | What it does | Source |
|---|---|---|---|
| EASY, COMPLEX, FREESTYLE (`('mode', 'easy' / 'complex' / 'free')`) | Top row | Switch mode. Each mode keeps its own picture and its own UNDO; brush, size and colour come along. First visit to EASY or COMPLEX opens the picker. From the show, any mode button leaves the show. A mode button also closes the gallery | `App.set_mode`, `App._show_tap`, `App._tap` |
| Volume (`'volume'`) | Top, left of CONSOLES | Drag: loudness 0 to 1 for every sound; speaker crossed out at 0. On lift, a ting at the new loudness, and the level is written to `volume.json` | `App._set_volume`, `App.pointer`, `ui.volume_slider` |
| CONSOLES (`'consoles'`) | Top right | On release, and only if the press began on it: leave for the console picker (exit 42) | `multi/switch_button.py`, `App.pointer` |
| Title / corner code (`'title'`, `'corner'`) | Top left, 220x220 px square | Four taps there, each within 1.5 s of the last and all within 5 s: system menu (exit 43). A tap anywhere else restarts the count | `multi/corner_code.py` |
| Round, crayon, spray, rainbow (`('brush', 'round' / 'crayon' / 'spray' / 'rainbow')`) | Left, 2x2 | Choose the brush. Its icon is drawn in the current colour, the round icon with a 3 px ink edge and each spray dot with an ink ring; the rainbow icon is always a rainbow. Spray held still keeps spraying. Rainbow cycles hue once per 400 px of finger travel and ignores the wheel | `paint.Canvas._segment`, `Canvas.hold`, `ui.brush_icon` |
| ERASER (`'eraser'`) | Left | Paints white paper back. Has its own size (starts 24 px); with it chosen, the size knob and the size ghost are white | `App._tap`, `paint.ERASER_RADIUS`, `ui.size_ghost` |
| Size slider (`'size'`) | Left | Brush radius 3 to 44 px (starts 14); finer steps at the small end. The knob is the brush at its real size and colour (white for the eraser). While dragging, the same size is drawn in the middle of the picture. Brushes and eraser remember separate sizes | `ui.slider_radius`, `App._slide`, `ui.size_ghost` |
| UNDO (`'undo'`) | Bottom left | One step back: a stroke (all fingers down together count as one), a CLEAR (even on a blank page), a page change, a gallery load. 15 steps per mode. Also closes the picker if a page is chosen | `paint.Canvas.undo`, `UNDO_MAX` |
| CLEAR (`'clear'`) | Under the picture, middle | Blank page (the colouring page's lines stay). Undoable, even on a blank page. No confirmation | `paint.Canvas.clear` |
| PICTURES (`'pictures'`) | Under the picture, right (EASY, COMPLEX) | Open or close the picker; stays open while no page is chosen | `App._tap` |
| Picker pictures (`('page', name or 0..8)`) | Over the picture | Crystals, mandala, pattern, butterfly, fish, owl, turtle, garden, mountains. Choosing a new page starts it blank (undoable); choosing the current one just closes the picker | `App.choose_page`, `pages.NAMES` |
| SAVE (`'save'`) | Under the picture, right (FREESTYLE) | Keep the drawing as a PNG in `saved/`; says SAVED! for 1.5 s and plays the tune. Blank page: the frame round the picture lights orange for 0.6 s; nothing is kept. Same picture again: SAVED!, no new file, no tune | `App.save`, `App._nudge`, `NUDGE_SHOW` |
| GALLERY (`'gallery'`) | Under the picture, left (FREESTYLE) | Open or close the gallery. While it is open, any other tool button tapped only closes it; a mode button closes it and changes mode | `App._tap`, `App.open_gallery` |
| Gallery picture (`('saved', i)`, 0 newest) | Gallery | Tap: load into FREESTYLE (undoable) and close. Drag up or down (18 px or more): scroll | `App._load_at`, `App._gallery_drag` |
| Bin (`('bin', i)`) | Corner of each gallery picture | First tap: bin turns red. Second tap: the file moves to `saved/deleted/`. Any other tap in the gallery cancels, except a tap on another bin, which arms that one instead | `App._load_at`, `App._delete_saved` |
| Colour wheel (`'wheel'`) | Right | Tap or drag: hue round the edge, paler towards a white middle. Dragging changes the colour continuously. Resets the shade bar to the middle | `wheel.ColorWheel.pick_wheel` |
| Shade bar (`'shade'`) | Under the wheel | Black at the far left, the colour itself in the middle, white at the right. A tap sets it at once | `wheel.shade`, `ColorWheel.pick_bar` |
| DONE! (`'done'`) | Bottom right | Start the show. On a blank page the frame round the picture lights orange for 0.6 s and no show starts. With the picker open, it finishes the painted page under it: the picker closes and the show starts | `App.finish`, `App._tap` |
| Painting (`'canvas'`) | The picture | Paint with the chosen brush, colour and size. Several fingers paint at once | `paint.Canvas.begin/move/end` |
| BACK (`'back'`) | Show, bottom left | Back to painting; her picture is as she left it (the neat version is not kept) | `App.leave_show` |
| AGAIN (`'again'`) | Show, bottom middle | Replay the show: the snap, then the movie (FREESTYLE: whichever of balloon or 3D was played last) | `App._play_show` |
| MOVIE / BALLOON (`'movie'`, `'balloon'`) | Show, right | Replay the page's movie / the balloon. Greyed if a page has no usable clip | `App._show_tap`, `ui.movie_button` |
| 3D (`'3d'`) | Show, right top (FREESTYLE) | Build (first time) and spin the 3D model, two turns in 8 s | `teddy.Teddy` |
| Picture in the show | Show | Tap during the snap: skip to the neat end. FREESTYLE drag: tilt the balloon (-1 to 1; 400 px from upright to full tilt, no further change) or turn the model (200 px a quarter turn, 400 px half a turn, 800 px a whole turn, no end stop) | `App._down`, `App._show_tap`, `SPIN_PX` |

### Gestures

Tap; drag to paint; press and hold (spray keeps spraying); drag on sliders, wheel and shade bar; drag to scroll the gallery; drag in the FREESTYLE show to tilt or turn. Several fingers can paint at once (`paint.Canvas`, per-pointer strokes); the videos use one finger only.

### Limits

| Limit | Value | Source |
|---|---|---|
| Brush radius | 3 to 44 px; brush starts 14, eraser 24 | `paint.MIN_RADIUS`, `MAX_RADIUS`, `BRUSH_RADIUS`, `ERASER_RADIUS` |
| UNDO depth | 15 steps per mode | `paint.UNDO_MAX` |
| Pages | 9 pictures, each in EASY and COMPLEX | `pages.PAGES`, `pages.LEVELS` |
| A shape counts as coloured in | half of it painted; shapes under 300 px and the open background never count | `tidy.COMPLETE_SHARE`, `MIN_TRACKED` |
| The tidy fills a shape | a quarter of it painted (the background: half) | `tidy.MIN_SHARE`, `OPEN_SHARE` |
| Finish delay | 0.8 s after the last shape, while the picture takes no paint | `main.FINISH_DELAY` |
| Snap | 1.2 s | `show.SECONDS` |
| Movie | 6 s at 12 fps, every page, both levels | `clips/*.npz` |
| Balloon | puffs in 0.9 s, rocks until 6 s | `balloon.INFLATE`, `SECONDS` |
| 3D spin | 2 turns in 8 s | `teddy.SECONDS`, `TURNS` |
| SAVED! | 1.5 s | `main.SAVED_SHOW` |
| Gallery | 3 across, 3 rows in view, scrolls; 18 px or more of movement turns a tap into a scroll | `ui.PICK_GRID`, `ui.DRAG_SLOP` |
| Volume | 0 to 1, on top of a fixed 0.32 level | `sound.VOLUME` |

### Refusals (nothing happens, no message)

- Painting during the 0.8 s between the last shape and the show (`App._down`).
- UNDO with nothing to undo (`Canvas.undo`).
- SAVE of the picture just saved: SAVED! shows, but no file is written (`App.save`).
- PICTURES while no page is chosen keeps the picker open (`App._tap`).
- MOVIE on a page with no clip, or a clip that no longer fits its page (greyed) (`movie.load`).

### What is kept

| What | Where | Survives leaving / power cut |
|---|---|---|
| Kept drawings | `~/.config/multi_console/little_painter/saved/*.png` on the kiosk | Yes (written atomically, fsynced) |
| Deleted drawings | `.../saved/deleted/` | Yes; never emptied |
| Volume | `.../little_painter/volume.json` | Yes |
| Region cache | `.../little_painter/regions/` | Yes (speed only) |
| The pictures on the pages, UNDO history, brush, size, colour | memory | **No**: lost on leaving Little Painter |

### Sounds

A ting per shape coloured in (eight bell notes up a pentatonic scale, then round again; the notes restart at the second note up when a different page is chosen); a four-note tune when the last shape is coloured in and when SAVE keeps a new file; a ting when the volume slider is let go. Played through ALSA on the Pi's HDMI audio (the screen's speakers) (`sound.py`, `App.choose_page`). Tapping DONE! by hand plays no tune.

### Media

Little Painter's movies are in `multi_console/programs/little_painter/clips/` (18 files, one per page and level), and its pages are drawn in code (`pages.py`).

## Not shown in the videos

- Several fingers at once: the videos use one finger only.
- The real sounds: the videos are silent, and captions name each sound.
- What happens after CONSOLES or the corner code: the console closes and another program opens.
- A greyed MOVIE button (no page lacks a clip).
- The screen flip and dimming set from the picker and the system menu (they apply to Little Painter, `multi/flip.py`, `multi/dim.py`).
