# Console picker

The console picker is the list of consoles. A console's CONSOLES button opens it; a tap on a console hands the kiosk (screen and LED strip) to that console. It also holds FLIP SCREEN, and the hidden corner code that opens the [System menu](../system/README.md).

Source: `multi_console/programs/picker/main.py` (one file), with `multi/handover.py` (exit codes, the list of consoles), `multi/flip.py`, `multi/corner_code.py`, `multi/dim.py` and the launcher, `multi_console/launcher.py`, which acts on what the picker hands it.

## Videos

| Part | Topic | Video | Length | Wiki page |
|---|---|---|---|---|
| 1 | Choosing a console: the list, slide-off to cancel, BACK | [01-choosing.mp4](https://github.com/bottobot/ResumeDash/releases/download/led-console-v1.0/picker-01-choosing.mp4) | 0:52 | [01-choosing.md](01-choosing.md) |
| 2 | FLIP SCREEN, the System menu corner code, the one-minute return | [02-flip-corner-wait.mp4](https://github.com/bottobot/ResumeDash/releases/download/led-console-v1.0/picker-02-flip-corner-wait.mp4) | 1:25 | [02-flip-corner-wait.md](02-flip-corner-wait.md) |

The videos are rendered files. Each has a `.srt` (captions with times) and a `.md` (the script as text) beside it.

In the videos the picker drives no LEDs, so the LED STRIP band is black. When the picker quits, the video does not run the launcher. It shows the console that would start next (Studio or Engine Bay), the picker, or the System menu.

## Inventory

Everything on the one screen, from `programs/picker/main.py`.

### The screen

| Thing | What it is | Source |
|---|---|---|
| CONSOLES | Title at the top, 48 px | `Picker.render` |
| One button per console | Every folder in `multi_console/programs/` with a `__main__.py`, except `picker` and `system`, sorted by folder name: DRAWN LIGHT, ENGINE BAY, GESTURAL, HELM DESK, PLAYGROUND, STUDIO, LITTLE PAINTER today. Labels from `LABELS` in `multi/handover.py`, else the folder name in capitals. Wrapped into centred rows, 36 px text | `layout`, `discover_programs` |
| Blue button | The console the picker was opened from (`MULTI_FROM_PROGRAM`) | `Picker.render` |
| BACK, FLIP SCREEN | Share the last row, centred as a pair | `layout` |
| Pressed colour | A button while a finger is on it | `Picker.render` |

### Controls and what each one does

| Control | What happens | Exit code | Source |
|---|---|---|---|
| A console button | Writes `{"program": "<name>"}` to `choice.json` in the picker's state folder and quits. The launcher starts that console and saves it as the console the kiosk starts with (boot default). Picking the console you came from starts it again from its saved state | 42 | `Picker.choose`, `launcher.py` `Launcher.switch` |
| BACK | The same as tapping the console you came from | 42 | `Picker.handle_event` |
| FLIP SCREEN | Turns the picture and the touch upside down at once, and saves `{"flipped": true/false}` in `display.json` beside the consoles' state folders. Every console reads it when it starts. The picker stays open | none | `Flip.toggle` |
| Four quick taps in the top-left corner | Opens the System menu. No `choice.json` is written; leaving the System menu returns to the console the picker came from | 43 | `CornerCode.tap`, `launcher.py` `serve` |
| No touch for 60 s | The same as BACK | 42 | `Picker.run`, `IDLE_TIMEOUT_S` |
| Press a button, slide off, let go | Nothing: a button acts only when the finger is lifted on the button it went down on | none | `Picker.handle_event` |
| Escape key, closing the window, SIGTERM, SIGINT | Quits without a choice: the launcher returns to the previous console | 0 | `Picker.handle_event`, `main` |

### Limits and rules

- **Corner code:** a 220 px square (`CORNER_PX`), 4 taps (`TAPS`), at most 1.5 s between taps (`GAP_S`) and 5 s for all four (`TOTAL_S`). A tap anywhere else starts the count again (`multi/corner_code.py`). A press that lands on a picker button breaks the count, even where a button reaches into the square (DRAWN LIGHT does) (`programs/picker/main.py` `Picker.handle_event`).
- **Idle return:** 60 s (`IDLE_TIMEOUT_S`), counted from the last press or release.
- **Screen brightness:** the System menu's SCREEN BRIGHTNESS is applied, read once when the picker starts (`Dimmer()` in `Picker.__init__`).
- **LEDs:** none. The launcher blanks the strip between any two programs (`launcher.py`, `clear_strip`).
- **Touch:** each finger is tracked on its own; SDL's mouse copies of touches are ignored. Press and release must be on the same button.
- **No scrolling:** the buttons wrap into rows; there is no limit check on how many consoles fit.

## What the videos cover

1. **Choosing a console (0:52):** CONSOLES in Studio, the blue button, a tap that hands over to Engine Bay, Engine Bay's CONSOLES again, a press slid off to cancel, and BACK.
2. **FLIP SCREEN, the corner code and the idle return (1:25):** the flip (Studio starts upside down too), slow corner taps that do nothing, four quick taps that open the System menu, and 60 s with no touch (55 of them skipped) bringing Studio back.
