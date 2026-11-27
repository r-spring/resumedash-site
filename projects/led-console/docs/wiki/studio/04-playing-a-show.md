# Studio 4: Playing a show

## Videos

| Part | Video | Length | Captions | Script |
|---|---|---|---|---|
| 4a: PLAY, STOP and the ruler | [04a-play-stop-ruler.mp4](https://github.com/bottobot/ResumeDash/releases/download/led-console-v1.0/studio-04a-play-stop-ruler.mp4) | 1:26 | [srt](../../videos/studio/04a-play-stop-ruler.srt) | [md](../../videos/studio/04a-play-stop-ruler.md) |
| 4b: The loop LENGTH | [04b-loop-length.mp4](https://github.com/bottobot/ResumeDash/releases/download/led-console-v1.0/studio-04b-loop-length.mp4) | 1:34 | [srt](../../videos/studio/04b-loop-length.srt) | [md](../../videos/studio/04b-loop-length.md) |

A show is a loop of a fixed length. The playhead runs across it, and on each lane the block under the playhead is what that stretch of the strip shows. On the SHOW page you start and stop the show, jump to any moment on the ruler (playing or stopped), and make the loop longer or shorter in 5 second steps. Both videos use the factory show Three zones (40 s): Left plays Fire, then a blue (ocean) Gradient from 20 s; Middle plays Rainbow throughout; Right plays Chase, then Twinkle from 25 s.

## Steps

### 4a: PLAY, STOP and the ruler
1. The orange playhead is the moment playing now. Under it, each lane plays its block. Each row is a lane, one stretch of the strip.
2. Tap STOP. The button reads PLAY, and the playhead and the clock stand still. The light keeps moving: Fire still flickers. Amber label: Studio is dimming the strip to protect the power supply.
3. Tap the ruler at 30 s. The playhead jumps there, even while stopped. Left now plays a blue Gradient, and Right a Twinkle.
4. Drag the ruler slowly back to 5 s. Fire and Chase are back at once, with no fade.
5. Tap PLAY. The show plays on from the playhead.
6. Tap the ruler at 17 s. At 20 s, while playing, Left fades from Fire into the blue Gradient over 2 s, the Gradient's FADE. Playing into a block blends; a jump on the ruler cuts.
7. Tap the ruler at 36 s. At the end (40 s) the show starts again from 0:00, with Fire and Chase. A show always loops.

Use STOP and the ruler to hold a moment while you edit it.

### 4b: The loop LENGTH
1. The show is 40 s, and its blocks reach the end.
2. Tap -5s. Refused, with the message "a block ends after that": nothing changes.
3. Tap +5s: 45 s. The ruler now runs to the new end, and after 40 s no block plays.
4. Tap the ruler at 36 s. At 40 s the blocks end and fade out. An empty stretch of a lane is dark, and then the loop starts again.
5. Tap -5s: back to 40 s, and no block ends after it now. The playhead stays put through the length change.
6. Tap +5s many times: at 130 s (past two minutes) the ruler marks every 30 s.
7. Tap +5s: 600 s, ten minutes, the longest. Tap +5s again: still 600 s, and no message. The shortest is 5 s (video 15c).

Make a show longer for slow change, and shorter for a quick repeating pattern.

## Reference

| On screen | Where | What it does | Range | Default |
|---|---|---|---|---|
| PLAY / STOP | SHOW page, top left of the timeline | Starts or stops the show's time. Acts on the press. Green STOP while playing, dark PLAY while stopped. | | playing |
| clock | right of PLAY / STOP | Time now / length, as mm:ss.t (only the time now when the block editor leaves no room). | | |
| ruler | under the transport row | Tap or drag to move the playhead to that time, playing or stopped. | 0 to the length | |
| playhead | orange line over the ruler and lanes | The moment playing now. | | 0:00 when a show loads |
| LOOP LENGTH -5s | SHOW page, top right | The show 5 s shorter. Refused with "a block ends after that" when a block ends past the new length. | 5 to 600 s | 40 s for a new show |
| LOOP LENGTH +5s | SHOW page, top right | The show 5 s longer. | 5 to 600 s | |

## Good to know
- **Stopped is not frozen.** STOP holds the show's time, not the effects: what is under the playhead keeps animating (`engine.py`, `ShowEngine.compute` draws every effect at the wall clock).
- **A jump is a hard cut.** Moving the playhead on the ruler changes lanes at once, without the blocks' fades (`engine.py`, `ShowEngine.seek` sets `_cut`). While playing, a change from one block to the next fades over the incoming block's FADE; into an empty stretch, over the outgoing block's (2 s for the Gradient and the Twinkle in Three zones).
- **Empty is dark.** A stretch of a lane with no block under the playhead is dark (`engine.py`, `ShowEngine.compute`).
- **The loop.** While playing, the playhead is its position at the last PLAY, ruler tap, load or edit, plus the time since, modulo the length (`engine.py`, `ShowEngine.play`, `seek`, `touch`, `compute`), so a show always loops.
- **A length change keeps the playhead where it is.** Only if the playhead is past the new end does it move: while playing it wraps round, to its position modulo the new length; while stopped it waits just before the new end (`engine.py`, `ShowEngine.touch`, `_refresh`, `compute`; `ui.py`, `StudioUI._apply`, `len-` and `len+`, which call `edited`).
- **Limits.** 5 to 600 s in 5 s steps (`show.py`, `MIN_LEN`, `MAX_LEN`, `LEN_STEP`). At either limit the button does nothing and shows no message; only a block in the way brings the message (`show.py`, `set_length`; `ui.py`, `StudioUI._apply`).
- **The ruler's marks.** A tick every 5 s with a label every 10 s; past 120 s a tick every 30 s, past 300 s every 60 s. Every second tick is labelled, so past 120 s a label comes every 60 s, and past 300 s every 120 s (`timeline.py`, `Timeline._bake_ruler`).
- **A ruler tap seeks to the nearest tenth of a second**, so the tick you tap reads its own second (`ui.py`, `StudioUI._apply`, `ruler`).
- **What is saved.** Playing or stopped is saved in `state.json` and restored at the next start; the length is saved in the show's file. The playhead is not saved: loading a show, or starting Studio, puts it at 0:00 (`ui.py`, `StudioUI._save`; `engine.py`, `ShowEngine.load`).
- **Power off does not stop the clock.** While the strip is off the show keeps running: the clock and the playhead move on, and the strip comes back at the moment the show has reached, as a hard cut (`host.py`, `Host.step_leds`; `engine.py`, `ShowEngine.advance`; see [Studio 3a](03-power-brightness.md)).
