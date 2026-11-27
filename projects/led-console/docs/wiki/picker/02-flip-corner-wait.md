# Console picker 2: FLIP SCREEN, the System menu, waiting

Video: [02-flip-corner-wait.mp4](https://github.com/bottobot/ResumeDash/releases/download/led-console-v1.0/picker-02-flip-corner-wait.mp4) (1:25) · [captions](../../videos/picker/02-flip-corner-wait.srt) · [script](../../videos/picker/02-flip-corner-wait.md)

| Part | File | Length |
|---|---|---|
| 2 | [02-flip-corner-wait.mp4](https://github.com/bottobot/ResumeDash/releases/download/led-console-v1.0/picker-02-flip-corner-wait.mp4) | 1:25 |

Three things besides choosing a console: FLIP SCREEN turns the whole kiosk upside down for a panel mounted the other way up; four quick taps in a corner open the System menu; and a picker left alone goes back to the console it came from after a minute.

## Steps
1. Tap FLIP SCREEN. The whole picture turns over, and FLIP SCREEN turns with it: taps land on what you see. The setting is saved for every console.
2. Tap BACK. Studio starts upside down too. On a panel mounted upside down, it looks the right way up. From here the video shows that panel as its viewer sees it.
3. Tap the corner four times, slowly. Nothing happens: taps more than 1.5 s apart do not count.
4. Tap the top-left corner four times, quickly. The System menu opens. The code stays in the top left you see.
5. Tap EXIT TO STUDIO. Leaving the System menu returns to the console the picker came from.
6. Tap CONSOLES.
7. Tap FLIP SCREEN again. It turns back, for a panel the right way up.

Left alone, the picker does not wait for ever. The video skips 55 of those seconds and says so. After 60 s with no touch, the picker closes and goes back to the console it came from (exit 42, as BACK does).

## Reference

| Control | Where | What it does | Range, default |
|---|---|---|---|
| FLIP SCREEN | Bottom row, right | Turns screen and touch 180 degrees; saved in `display.json` beside the consoles' folders | Off at first; stays as set |
| Corner code | 220 px square at the top left of the picture: on an upside-down panel, the top left you see | Exit 43: System menu | 4 taps, 1.5 s apart at most, 5 s in all |
| Idle return | (no control) | After 60 s with no touch: back to the console you came from | 60 s, `IDLE_TIMEOUT_S` |

## Good to know
- The flip is read by each program when it starts (`multi/flip.py`); the picker shows it at once because it is the one that changed it (`Flip.toggle`).
- A tap anywhere outside the corner starts the code's count again (`CornerCode.tap`).
- On a panel mounted upside down, FLIP SCREEN makes the picture look the right way up, and the System code is in the top-left corner the person sees. Only on a panel the right way up, showing a flipped picture, does it sit at the bottom right. The picker mirrors each touch before it tests the corner (`programs/picker/main.py` `Picker.handle_event`: `self.flip.event(event)` first, then `self.corner.tap(pos, ...)`; `multi/flip.py` module docstring).
- A press that lands on a picker button belongs to the button and breaks the corner code, even where a button reaches into the 220 px corner square (DRAWN LIGHT does) (`programs/picker/main.py` `Picker.handle_event`: `self.corner.reset()` when `key is not None`).
- The idle return means a picker opened by mistake never leaves the kiosk sitting on the list (`programs/picker/main.py` `Picker.run`, `IDLE_TIMEOUT_S = 60.0`).
