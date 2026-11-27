# Drawn Light 13: Pause all, Clear and saving

| Part | Video | Length |
|---|---|---|
| 13 | [13-pause-clear-save.mp4](https://github.com/bottobot/ResumeDash/releases/download/led-console-v1.0/drawn_light-13-pause-clear-save.mp4) · [captions](../../videos/drawn_light/13-pause-clear-save.srt) · [script](../../videos/drawn_light/13-pause-clear-save.md) | 1:56 |

The two buttons at the bottom of the panel act on the whole drawing (Pause all) or on the selected segment (Clear segment N). Saving needs no button.

## Steps
(The first start shows the demo drawing, with segment 1 selected.)
1. Tap PAUSE ALL: every segment and the effect freeze, and the strip holds still. The readout turns amber, with `PAUSED · ` in front, and the button reads `Play all`.
2. Draw along the strip. Drawing still works: the stroke waits, lit, until you play. The amber label means the console is dimming the strip to protect the power supply.
3. Tap PLAY ALL: everything carries on, and the new stroke replays. Pause holds a picture still while you draw the next part.
4. Tap PATH: segment 1 also holds two roads, drawn in Path before.
5. Tap CLEAR SEGMENT 1. The first tap only asks: the button reads `Tap to confirm`, and the message says `Tap again to erase segment 1's Path roads. Its other modes keep theirs.`
6. Tap it again within 3 s. The roads are gone, and their comets with them.
7. Tap LOOP: the Loop strokes are all still here. CLEAR SEGMENT erases only what the current mode drew (in FRAMES, one frame).
8. Tap CLEAR SEGMENT 1 once: it asks first. Wait 3 s, and the request is called off. Nothing was erased, and the button reads `Clear segment 1` again.
9. There is no save button: the drawing is saved half a second after your finger lifts.
10. Tap PAUSE ALL. Then a power cut: the console stops with no warning, and no save is made on the way out.
11. When the power comes back, Drawn Light starts again by itself. The drawing is back: segment 1's strokes are there, and the roads are not. It is playing, because PAUSE ALL is not kept.

Recap: PAUSE ALL freezes; CLEAR SEGMENT asks, then erases one mode; saving is automatic.

## Reference

| Control | What it does |
|---|---|
| Pause all / Play all | Stops and restarts every segment's clock and the effect's (`main.py` steps the engine only while `ui.running`) |
| Clear segment N | Empties the selected segment's current mode: Loop strokes, Path roads, Ripples sources, or the Frames frame being painted (`engine.py` `Engine.clear`). It acts only on a second tap within 3 s (`ui.py` `_confirmed`, `CONFIRM_S`) |

## Saving
- No save button. The drawing (`drawing.json`) is written once the glass has been quiet for 0.5 s, or once a change has waited 5 s with no finger down, and never while a finger is down. It is also written on every exit (`host.py` `maybe_persist`, `PERSIST_QUIET_S`, `PERSIST_DEADLINE_S`, `shutdown`).
- Every write goes to a temporary file, is flushed to the SD card, then renamed over the old one: a power cut leaves the old drawing or the new one, never a broken file (`host.py` `write_text_atomic`).
- On start the saved drawing comes back where it was, replays mid-way included. A drawing that will not load is replaced by the demo (`host.py` `_restore`, `Engine.from_dict`).
- What comes back after a power cut is what the last quiet save wrote.
- LED settings and BRIGHTNESS are in `settings.json`, written the same safe way.

## Good to know
- Pause all is not saved: the console always starts playing.
- While paused, a Loop stroke's timing is still recorded with the real clock (`engine.py` `touch_move`).
- Clear needs a second tap within 3 s, and calling it off needs no action (`ui.py` `CONFIRM_S`, `_fire` 'clear', `_confirmed`, `tick`). There is still no undo.
- Up to three fingers can draw at once, each its own stroke, road or ripple (`MAX_POINTERS`).
