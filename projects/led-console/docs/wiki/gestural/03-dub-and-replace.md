# Gestural 3: Overdubbing with DUB and replacing with REC

Video: [03-dub-and-replace.mp4](https://github.com/bottobot/ResumeDash/releases/download/led-console-v1.0/gestural-03-dub-and-replace.mp4) (1:10) · [captions](../../videos/gestural/03-dub-and-replace.srt) · [script](../../videos/gestural/03-dub-and-replace.md)

**DUB** adds a new stroke to a loop. **REC** starts the loop over: the new take replaces the old one when your finger lifts. Track 1 starts as a violet sweep over the left half of the strip. While DUB is armed the row reads `OVERDUB`; while REC is armed it reads `RECORDING`.

## Steps
1. Tap `DUB` on Track 1. The row reads `OVERDUB`. Your next stroke is added to the loop.
2. Paint a wide flare on the right. The loop still has one light per track: each lap it visits the flare, then the sweep.
3. Tap `REC` on Track 1. The row reads `RECORDING`. REC starts a new take at the tap. The old loop plays until you lift.
4. Draw a short stroke on the right. The sweep and the flare are gone; only the new short stroke plays.
5. Tap `REC` twice. Nothing drawn, so nothing is replaced: the short stroke still plays.

Recap: DUB builds a loop up; REC starts it over.

## Reference
| Button | Where | Status while armed | What the next stroke does |
|---|---|---|---|
| `DUB` | Row buttons, top row, middle | `OVERDUB` | Adds the stroke to the loop. The stroke ends when the finger lifts, and the row reads `PLAYING` again. Tapping `DUB` again with nothing drawn ends the overdub and adds nothing. |
| `REC` | Row buttons, top row, left | `RECORDING` | Starts a new take at the tap. The old loop keeps playing until the finger lifts, then the take replaces it. Tapping `REC` again with nothing drawn keeps the old loop. |

## Good to know
- The take replaces the loop only when the finger lifts (`engine/track.py` `finish_recording`, `spline.replace`). Until then the old loop keeps playing (`engine/track.py` `render`).
- With `REC` or `DUB` armed, the first touch on the ribbon records at once. The 12 px rule applies only to an empty row (`ui/looper_deck.py` `_on_touch_down`).
- An overdub is merged into the loop, so the loop keeps one light per track, visiting each stroke as its lap reaches it (`engine/spline.py` `CatmullRomSpline.extend`).
- The Cockpit's `RECORD` and `OVERDUB` buttons do the same for the chosen track (page 11).
