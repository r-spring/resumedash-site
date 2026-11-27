# System menu 1: The tiles, BACK and EXIT

Video: [01-home.mp4](https://github.com/bottobot/ResumeDash/releases/download/led-console-v1.0/system-01-home.mp4) (1:05) · [captions](../../videos/system/01-home.srt) · [script](../../videos/system/01-home.md)

| Part | File | Length |
|---|---|---|
| 1 | [01-home.mp4](https://github.com/bottobot/ResumeDash/releases/download/led-console-v1.0/system-01-home.mp4) | 1:05 |

The System menu is where the kiosk itself is set up: network, sound, the Pi's password, power. It is not a console and drives no LEDs; the strip stays dark while it is open. From Studio and most consoles, four quick taps in the top-left corner open it (Light Playground has no such corner code; see the [System menu index](README.md)). EXIT leaves it and returns to the console you came from.

## Steps
1. In Studio, tap the top-left corner four times, quickly. The console closes with exit code 43, and the launcher opens the System menu in Studio's place. Its nine tiles: WI-FI and BLUETOOTH (the connections), PASSWORD (the Pi's login password), LEDS (strip length and supply for two consoles), SCREEN + VOLUME (screen brightness and sound), GAMES (start a retro game), VERSION (which software the kiosk runs), OLD APP (the earlier LED program) and POWER (restart, reboot or switch off).
2. Tap SCREEN + VOLUME. Each tile opens its own screen, with its name in the header.
3. Tap BACK, top left. It returns to the tiles. EXIT leaves the menu for the console you came from. (GAMES has `BACK TO MENU` at the bottom instead.)
4. Tap EXIT TO STUDIO. The menu closes with exit code 0, and the launcher starts Studio again from its saved state: Studio comes back, with its saved work.

## Reference

| Control | Where | What it does |
|---|---|---|
| WI-FI | Tile, top row | Networks: join, scan, forget ([2a-2c](02-wifi.md)) |
| BLUETOOTH | Tile, top row | Controllers and speakers ([3a-3b](03-bluetooth.md)) |
| PASSWORD | Tile, top row | The Pi user's login password ([4](04-password.md)) |
| LEDS | Tile, middle row | Engine Bay's and Gestural's strip settings ([5a-5b](05-leds.md)) |
| SCREEN + VOLUME | Tile, middle row | Touchscreen brightness and sound volume ([6](06-screen-volume.md)) |
| GAMES | Tile, middle row | Retro games through RetroArch ([7a-7b](07-games.md)) |
| VERSION | Tile, bottom row | Which software the kiosk runs ([8](08-version-oldapp.md)) |
| OLD APP | Tile, bottom row | The LED program from before the consoles ([8](08-version-oldapp.md)) |
| POWER | Tile, bottom row | Restart the consoles, reboot, power off ([9](09-power.md)) |
| BACK | Top left of every tile's screen; GAMES has `BACK TO MENU` at the bottom instead | Back to the tiles |
| EXIT TO <console> | Blue bar at the bottom | Leave the menu for the console you came from (exit 0). Reads plain EXIT when the console is not known |

## Good to know
- The System menu has no corner code of its own; EXIT (or Escape on a keyboard) is the way out (`screens/home.py`, `main.py` `App.handle_event`).
- A tile whose screen module is missing shows the toast COMING SOON; one that fails to open shows `<TILE> FAILED` (`HomeScreen.open`). All nine exist today, so neither is filmed.
- After a game or the old app (exit 44), the launcher runs the menu again and it reopens on the same tile (`nav.json`, `App.__init__`).
- The menu follows FLIP SCREEN and the screen brightness like every console, Light Playground included (`programs/playground/__main__.py` `AdapterFlip`, `Dimmer`).
- The corner code is in Studio, Engine Bay, Gestural, Helm Desk, Drawn Light, Little Painter and the picker (`multi/corner_code.py` users). Light Playground runs the older `src/` app: its eight corner taps open its own LED setup, and it exits only with 42 or 0, or 45 on a remote switch (`src/ui/app.py` lines 370-375, `on_corner_code = self.open_led_setup`; the exit codes are in `programs/playground/__main__.py`).
