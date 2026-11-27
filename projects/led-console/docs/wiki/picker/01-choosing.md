# Console picker 1: Choosing a console

Video: [01-choosing.mp4](https://github.com/bottobot/ResumeDash/releases/download/led-console-v1.0/picker-01-choosing.mp4) (0:52) · [captions](../../videos/picker/01-choosing.srt) · [script](../../videos/picker/01-choosing.md)

| Part | File | Length |
|---|---|---|
| 1 | [01-choosing.mp4](https://github.com/bottobot/ResumeDash/releases/download/led-console-v1.0/picker-01-choosing.mp4) | 0:52 |

The picker moves the kiosk from one console to another. Every console has a CONSOLES button that opens it. Tap a console and the picker closes at once, leaving the launcher a note of which console to start next; that console then owns the screen and the LED strip. BACK goes back to the console you came from.

## Steps
1. In Studio, tap CONSOLES. The picker opens with one button per console. The console you came from is the **blue** button. The strip stays dark while the picker is open: the launcher blanks it between programs, and the picker drives no LEDs.
2. Tap ENGINE BAY. The picker closes with exit code 42 and writes `{"program": "engine_bay"}` to `choice.json`. Engine Bay takes over the screen and the strip, and it is also the console the kiosk starts with.
3. Tap Engine Bay's CONSOLES. The picker opens again, with ENGINE BAY blue.
4. Press GESTURAL, slide the finger off it, then let go. Nothing happens: a button acts only if you let go on it, and the picker stays open.
5. Tap BACK. It returns to the console you came from, Engine Bay, started again from its saved state, exactly as if you had tapped its blue button.

## Reference

| Control | Where | What it does | Notes |
|---|---|---|---|
| Console buttons | Middle, in centred rows | Hand the kiosk to that console (exit 42, `choice.json`) | One per folder in `programs/` with a `__main__.py`, except picker and system, sorted by folder name (`discover_programs` in `multi/handover.py`) |
| Blue button | Among them | The console the picker was opened from | From `MULTI_FROM_PROGRAM` |
| BACK | Bottom row, left | Same as the blue button | |
| FLIP SCREEN | Bottom row, right | See [video 2](02-flip-corner-wait.md) | |

## Good to know
- A button acts on release, and only if the finger lifts on the button it pressed (`Picker.handle_event`). Sliding off cancels.
- Choosing (or going BACK to) the console you came from starts it as a new process: its saved settings and work come back, anything unsaved does not (`launcher.py` `Launcher.switch`).
- The chosen console becomes the boot default, so the launcher starts it after a restart or a power cut (`Launcher.save_active`).
- The picker uses the System menu's SCREEN BRIGHTNESS, read once when it opens (`Dimmer()` in `Picker.__init__`).
- After a tap the chosen console appears: Engine Bay takes the screen and lights the strip, and BACK brings Engine Bay back. The video does not run the launcher, so the chosen console simply appears.
