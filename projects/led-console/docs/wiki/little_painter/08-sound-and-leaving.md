# Little Painter 8: Sound, and leaving

| Part | Video | Length |
|---|---|---|
| 8 | [08-sound-and-leaving.mp4](https://github.com/bottobot/ResumeDash/releases/download/led-console-v1.0/little_painter-08-sound-and-leaving.mp4) · [captions](../../videos/little_painter/08-sound-and-leaving.srt) · [script](../../videos/little_painter/08-sound-and-leaving.md) | 2:06 |

Little Painter is the only console with sound (the kiosk starts every console silent; Little Painter alone turns sound on, `sound.py`): a ting for each shape coloured in and a little tune at the end of a page and on SAVE. The volume slider sets how loud. This page also covers leaving: CONSOLES, the system-menu code, and what is kept.

## Steps
1. In EASY, on the fish, tap orange.
2. Colour the body. Each shape counts as it is coloured in, and a ting sounds: a bell note. Each ting is a note higher: eight notes, then round again. A new picture starts again at the second-lowest note.
3. Tap FREESTYLE.
4. Tap blue.
5. Draw.
6. Tap SAVE. SAVED! and a tune. The tune means a new drawing is kept. The tune also plays when a colouring page is all coloured in.
7. Drag the volume all the way left. The speaker is crossed out: silent.
8. Drag it to the middle. On letting go, a ting plays at the new loudness.
9. Press CONSOLES, slide off it, and let go. Letting go off the button does nothing. A passing hand is safe.
10. Tap CONSOLES. Little Painter closes with exit code 42, and the list of consoles opens. Chosen again from the list, Little Painter starts with a fresh page: unsaved pictures are gone.
11. Tap GALLERY. The SAVEd drawing is still here. The volume is kept too, even through a power cut.
12. Tap GALLERY to close it.
13. Tap the corner four times, slowly. Too slow: nothing happens. Small fingers will not open it by chance.
14. Tap the corner four times, quickly. Little Painter closes with exit code 43, and the system menu opens. Four quick taps in this corner open the system menu, for adults.

Recap: drag the volume; SAVE what she wants to keep; CONSOLES to leave.

## Reference

| On screen | Where | Does | Range, default |
|---|---|---|---|
| Volume slider | Top | Loudness of every sound; speaker icon shows one to three waves, crossed out at 0 | 0 to 1, starts 1 |
| CONSOLES | Top right | Leave for the console picker, on release, and only if the press began on it | |
| Title (corner code) | Top left, 220 x 220 px square | Four taps, each within 1.5 s of the last, all within 5 s: system menu. Slower taps do nothing | |

## Good to know
- Sounds are made in code, played through the Pi's HDMI audio (the screen's own speakers), since the analogue jack is turned off. With no sound device Little Painter is simply quiet (`sound.init_audio`).
- The ting notes climb eight steps of a pentatonic scale, then start again. They also start again at the second-lowest note when a different page is chosen (`sound.NOTES`, `App.choose_page`, `sound.Sounds.ting`).
- The tune plays at the automatic finish and when SAVE writes a new file; not when DONE! is tapped by hand, and not on a repeated SAVE (`main.App._paint_tick`, `App.save`).
- The volume is written to `volume.json` atomically on release (`main.App.pointer`).
- **Leaving forgets the pages.** The pictures on EASY, COMPLEX and FREESTYLE, the UNDO history, the brush, size and colour live in memory only. Only SAVEd FREESTYLE drawings and the volume are kept (`main.App.__init__`, `App.saved_files`).
- Choosing Little Painter again from the console list starts it fresh on the same saved state: a fresh page, the SAVEd drawings in the GALLERY, and the volume where it was (`App.__init__`: canvases in memory; volume read from `volume.json`).
- The code zone is the 220 x 220 px square in the top-left corner; the title sits in it, but the square is not only the title (`multi/corner_code.CORNER_PX`, `ui.py` module docstring).
- Exits: CONSOLES gives exit code 42 (picker) (`multi/switch_button.py`, `handover.SWITCH_EXIT_CODE`); the corner code gives 43 (system menu) (`multi/corner_code.py`, `handover.SYSTEM_EXIT_CODE`); a remote switch gives 45 (`multi/lifecycle.py`). Escape, closing the window, SIGTERM, SIGINT and `MULTI_EXIT_AFTER_FRAMES` give 0 (`main.py` module docstring, `main.main`, `App.run`).
- The LED strip is off while Little Painter runs (the launcher blanks it between programs: `multi_console/launcher.py`, `blank.blank_strip`).
- Screen flip and screen dimming, set in the picker and the system menu, apply to Little Painter as to every console (`multi/flip.py`, `multi/dim.py`).
