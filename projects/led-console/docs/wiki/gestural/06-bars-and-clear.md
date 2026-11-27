# Gestural 6: Loop length BARS, transport and clearing

Video: [06-bars-and-clear.mp4](https://github.com/bottobot/ResumeDash/releases/download/led-console-v1.0/gestural-06-bars-and-clear.mp4) (1:40) · [captions](../../videos/gestural/06-bars-and-clear.srt) · [script](../../videos/gestural/06-bars-and-clear.md)

**BARS** sets how long a row's loop lasts. **PAUSE**, **RESET** and **RUN** control the clock, **CLR** empties one row, and **CLEAR ALL** empties all four. In this example Tracks 2 to 4 are muted, so only Track 1 lights the strip. Track 1 is 1 BAR, so its violet sweep laps every 2 seconds at 120 BPM.

## Steps
1. Tap `1 BAR` on Track 1. `2 BARS`: the same sweep, stretched to 4 seconds a lap.
2. Tap it twice more. `8 BARS`: 16 seconds a lap, an eighth of the old speed.
3. Tap it once more. After 8 it starts again at `1 BAR`.
4. Tap `PAUSE`. The clock stops and every light holds still. The button reads `RUN`.
5. Tap `RESET`. The clock reads `BAR 1.1 00:00.0`: back to the start. Each loop restarts from its own offset, so the playheads differ.
6. Tap `RUN`. The clock runs again and the button reads `PAUSE`.
7. Tap `MUTE` on Tracks 2, 3 and 4. Tracks 2 to 4 play again.
8. Tap `CLR` on Track 1. Track 1 is `EMPTY`; Tracks 2, 3 and 4 keep playing.
9. Tap `CLEAR ALL`. All four rows are `EMPTY` and the strip is dark: 0.0 A.

Recap: BARS stretches a loop; PAUSE, RESET and RUN work the clock; CLR empties.

## Reference
| Control | Where | What it does | Range | Default |
|---|---|---|---|---|
| `BARS` | Row buttons, bottom right | Cycles the row's loop length: 1 BAR, 2 BARS, 4 BARS, 8 BARS, then 1 BAR (`BAR_CYCLE`). The points are kept. | 1, 2, 4 or 8 bars | Set by the show: Cosmic Nebula has 4, 2, 1 and 4 |
| `PAUSE` and `RUN` | 1 LOOPER, top band | Stops or starts the clock; the lights hold while it is stopped. The button reads `PAUSE` while playing and `RUN` while paused. | — | Playing |
| `RESET` | 1 LOOPER, top band | Sets the clock to `BAR 1.1 00:00.0` (`restart_master_clock`). | — | — |
| `CLR` | Row buttons, top right | Empties that row only (`track.clear()`). The row's BARS setting stays. | — | — |
| `CLEAR ALL` | 1 LOOPER, top band | Empties all four rows (`clear_all_tracks`). | — | — |
| `BAR x.y` readout | 1 LOOPER, top band | The bar and beat of the clock. The bar counts 1 to 4 whatever the loop length (`update_labels`). | 1.1 to 4.4 | 1.1 |

## Good to know
- Changing BARS never moves or resamples the points. They are stored as fractions of the loop (`engine/spline.py` `GesturePoint`), and BARS changes only how many beats one loop lasts (`engine/track.py` `loop_duration_s`).
- Each show gives its loops different phase offsets, so the playheads do not line up after RESET. Cosmic Nebula uses 0, 0.25, 0.5 and 0.75 of the loop (`engine/scene_store.py`).
- Loops of different lengths meet again only at the common multiple of their lengths, and only when their speeds and phase offsets are equal (`engine/track.py` `render`).
- CLEAR ALL leaves every row `EMPTY` and the strip dark (`ui/looper_deck.py` `clear_all_tracks`).
