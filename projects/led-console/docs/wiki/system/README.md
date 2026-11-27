# System menu

The System menu sets up the kiosk itself: Wi-Fi, Bluetooth, the Pi's password, two consoles' LED settings, screen brightness and volume, games, the software version, the old LED app, and restart, reboot and power off. Open it from a console with four quick taps in the top-left corner (exit code 43): from Studio, Engine Bay, Gestural, Helm Desk, Drawn Light, Little Painter and the picker. Light Playground has no System corner code: its eight corner taps open its own LED setup, and it exits only with 42 or 0 (`src/ui/app.py` lines 370-375, `on_corner_code = self.open_led_setup`). The launcher runs the menu and tells it which console it came from.

Source: `multi_console/programs/system/` (`main.py` the app and its screen stack, `ui.py` the widgets and keyboards, `games_data.py`, and one module per tile in `screens/`), with `multi/sysops.py` (every system command), `multi/dim.py`, `multi/osk.py` (the keyboards) and `multi/flip.py`.

## Videos

| Part | Topic | Video | Length | Wiki page |
|---|---|---|---|---|
| 1 | The tiles, BACK and EXIT | [01-home.mp4](https://github.com/bottobot/ResumeDash/releases/download/led-console-v1.0/system-01-home.mp4) | 1:05 | [01-home.md](01-home.md) |
| 2a | Wi-Fi: what it shows, SCAN, joining an open network | [02a-wifi-join.mp4](https://github.com/bottobot/ResumeDash/releases/download/led-console-v1.0/system-02a-wifi-join.mp4) | 1:14 | [02-wifi.md](02-wifi.md) |
| 2b | Wi-Fi with a password: the keyboard, too short, wrong, right | [02b-wifi-password.mp4](https://github.com/bottobot/ResumeDash/releases/download/led-console-v1.0/system-02b-wifi-password.mp4) | 1:40 | [02-wifi.md](02-wifi.md) |
| 2c | Forgetting a Wi-Fi network | [02c-wifi-forget.mp4](https://github.com/bottobot/ResumeDash/releases/download/led-console-v1.0/system-02c-wifi-forget.mp4) | 0:55 | [02-wifi.md](02-wifi.md) |
| 3a | Bluetooth: scanning and pairing | [03a-bluetooth-pair.mp4](https://github.com/bottobot/ResumeDash/releases/download/led-console-v1.0/system-03a-bluetooth-pair.mp4) | 1:02 | [03-bluetooth.md](03-bluetooth.md) |
| 3b | Bluetooth: disconnect, connect, forget | [03b-bluetooth-manage.mp4](https://github.com/bottobot/ResumeDash/releases/download/led-console-v1.0/system-03b-bluetooth-manage.mp4) | 1:11 | [03-bluetooth.md](03-bluetooth.md) |
| 4 | Changing the password | [04-password.mp4](https://github.com/bottobot/ResumeDash/releases/download/led-console-v1.0/system-04-password.mp4) | 1:31 | [04-password.md](04-password.md) |
| 5a | LED COUNT, from the System menu | [05a-leds-count.mp4](https://github.com/bottobot/ResumeDash/releases/download/led-console-v1.0/system-05a-leds-count.mp4) | 1:26 | [05-leds.md](05-leds.md) |
| 5b | MAX BRIGHTNESS and SUPPLY LIMIT | [05b-leds-brightness-supply.mp4](https://github.com/bottobot/ResumeDash/releases/download/led-console-v1.0/system-05b-leds-brightness-supply.mp4) | 1:25 | [05-leds.md](05-leds.md) |
| 6 | Screen brightness and volume | [06-screen-volume.mp4](https://github.com/bottobot/ResumeDash/releases/download/led-console-v1.0/system-06-screen-volume.mp4) | 1:33 | [06-screen-volume.md](06-screen-volume.md) |
| 7a | Games: picking and starting one | [07a-games-play.mp4](https://github.com/bottobot/ResumeDash/releases/download/led-console-v1.0/system-07a-games-play.mp4) | 1:14 | [07-games.md](07-games.md) |
| 7b | Games: empty folders, drags, the way out | [07b-games-empty-and-back.mp4](https://github.com/bottobot/ResumeDash/releases/download/led-console-v1.0/system-07b-games-empty-and-back.mp4) | 0:55 | [07-games.md](07-games.md) |
| 8 | VERSION and OLD APP | [08-version-oldapp.mp4](https://github.com/bottobot/ResumeDash/releases/download/led-console-v1.0/system-08-version-oldapp.mp4) | 1:26 | [08-version-oldapp.md](08-version-oldapp.md) |
| 9 | Restart, reboot and power off | [09-power.mp4](https://github.com/bottobot/ResumeDash/releases/download/led-console-v1.0/system-09-power.mp4) | 1:17 | [09-power.md](09-power.md) |

The videos are rendered files. Each has a `.srt` (captions with times) and a `.md` (the script as text) beside it.

### How the videos were made

The videos use a stand-in for the Pi. The System menu runs as it does on the kiosk, but every command it sends goes to the stand-in, which answers in the Pi's formats and keeps a pretend Wi-Fi, Bluetooth and volume. No real system command runs in the videos, and RetroArch and the old app are never started.

In the videos, the LED STRIP band is black (the menu drives no LEDs), and its label shows the last command that changed something on the stand-in Pi (`STAND-IN PI ran: ...`). Reads (`nmcli dev`, `bluetoothctl info`, `wpctl get-volume`, `hostname -I`) are not shown.

The stand-in's numbers are not the Pi's. Network names, Bluetooth devices, game titles and VERSION's values are invented, and the hostname shown is `led-kiosk`. The addresses are invented too: one per network, in the documentation range 192.0.2.0/24 (HomeNet 192.0.2.46, HomeNet_5G 192.0.2.47, Neighbour Net 192.0.2.118, Cafe Free WiFi 192.0.2.203), set by the video driver (`tools/demo_videos/system_driver.py` `_sample`, `SAMPLE_HOSTNAME`, `SAMPLE_IPS`). VERSION's uptime is a fixed sample, `3 DAYS  4 H  12 MIN`, not a real uptime (`SAMPLE_UPTIME_S`). Timing is round numbers on the video's clock: a Wi-Fi scan 2.5 s, a Bluetooth scan 10.4 s, a join 3 s. Video 2a lengthens the join to 8 s so the refusal can be seen while it runs (`system_driver.py` `DELAYS`, `SystemDriver.delays`).

## Inventory

### The app (`main.py`, `ui.py`)

| Thing | What it does | Source |
|---|---|---|
| Screen stack | Home at the bottom; each tile pushes its screen; BACK pops it. Keyboards are screens too | `App.push`, `App.pop` |
| Toast | A short message in a blue box near the bottom, 2.5 s unless the screen asks longer (POWER: 10 s) | `App.toast` |
| Slow work | Every system command runs on a worker thread; its answer arrives later on the main loop. An error with no handler shows FAILED | `App.run_async`, `App.drain` |
| Leaving | Exit 0 (EXIT, Escape, window close): the launcher returns to the console it came from. Exit 44: run the process in exec.json, then come back | `App.exit`, `App.exec_and_exit` |
| nav.json | Remembers the open tile across an exit 44, so the menu reopens on it (once) | `App.__init__`, `App.exec_and_exit` |
| Screen flip | Follows FLIP SCREEN (set in the picker, saved in `<state root>/display.json` as `{"flipped": bool}`, a different file from the brightness file below) | `multi/flip.py` `FILE_NAME`, `default_path` |
| Screen brightness | Applied to every frame, from `<state root>/system/display.json` | `multi/dim.py` `_path` |
| LEDs | None | `main.py` docstring |
| SIGUSR1 | Saves the next frame to `shot.png` in its state folder | `App.request_shot` |

### Home (`screens/home.py`)

Nine tiles in a 3 x 3 grid, and a blue bar below: **EXIT TO <console>** (or EXIT when the console is not known). A tile whose screen module is missing shows the toast COMING SOON; one that fails to open shows `<TILE> FAILED`. All nine exist today.

| Tile | Screen | Commands it can send |
|---|---|---|
| WI-FI | `wifi.py` | `nmcli` status, scan (`sudo -n`), connect (`sudo -n`), saved list, delete (`sudo -n`) |
| BLUETOOTH | `bluetooth.py` | `sudo -n bluetoothctl` devices, info, scan, pair (one `bluetoothctl` script: pair, trust, connect), connect, disconnect, remove |
| PASSWORD | `password.py` | `sudo -n chpasswd` |
| LEDS | `leds.py` | none (writes Engine Bay's and Gestural's settings.json) |
| SCREEN + VOLUME | `display_audio.py` | `wpctl get-volume`, `wpctl set-volume` |
| GAMES | `games.py`, `games_data.py` | none (exit 44 to RetroArch) |
| VERSION | `version.py` | `hostname -I` |
| OLD APP | `oldapp.py` | none (exit 44 to `/opt/led-controller/run-old-app.sh`) |
| POWER | `power.py` | `sudo -n systemctl restart multi_console.service`, `sudo -n systemctl reboot`, `sudo -n systemctl poweroff` |

Every privileged command runs as `sudo -n` (`multi/sysops.py` `SUDO = ["sudo", "-n"]`, line 18), so a sudo that would ask for a password fails at once, and its message becomes the toast.

### Keyboards (`ui.py`, `multi/osk.py`)

Every keyboard has a `clear` key between the field and `cancel` (or `show`/`hide`) that empties the field in one tap. A character refused because the field is full turns the field's edge amber and shows `FULL` until the next key (`multi/osk.py` `Keyboard._rebuild`, `handle`, `FULL_TAG`).

| Keyboard | Keys | Rules |
|---|---|---|
| Text (`TextEntry`) | Letters, `shift` (one letter), `123` (digits and every printable symbol), `ABC`, `space`, `backspace`, `clear`, `done`, `cancel`; `show`/`hide` on password fields | DONE with fewer than the screen's minimum: toast `AT LEAST n CHARACTERS`, keyboard stays. At the maximum, a character that does not fit is refused and the field shows `FULL`. CANCEL closes with nothing done. Passwords show as stars until SHOW |
| Number (`NumberEntry`) | `0`-`9`, `clear`, `backspace`, `done`, `cancel`; at most 6 digits | Shows `NOW <value>` and `<lo> TO <hi>`. DONE out of range: toast `<lo> TO <hi>`, keypad stays. DONE on an empty field closes with nothing saved (`ui.py` `NumberEntry`, `max_len=6`) |

### WI-FI (`screens/wifi.py`)

| Control or readout | What it does | Limits and messages |
|---|---|---|
| Status line (header) | `CONNECTED TO <name>   <ip>` in green, `NOT CONNECTED`, `NO WI-FI ADAPTER`, or `CONNECTING TO <name>` while joining | Names shortened to 24 characters (21 + `...`) (`wifi.py` `clean`, `show_status`) |
| SCAN | Rescans with `sudo -n nmcli -t -f IN-USE,SSID,SIGNAL,SECURITY dev wifi list --rescan yes` (30 s timeout); the heading reads `NETWORKS   SCANNING`. Also runs when the screen opens | A second SCAN while one runs is ignored. `SCAN FAILED` only when the scan itself raises an error; a command that cannot run, times out or fails gives `NO NETWORKS FOUND` (`sysops.wifi_scan`; `WifiScreen.scan`, `on_enter`) |
| NETWORKS list | One row per name (the strongest copy); the joined network first, then the rest by signal. `LOCK` = needs a password; `n/4` = signal bars, `(signal + 24) // 25` (`WifiScreen.set_nets`, `bars`) | Empty: `SCANNING` or `NO NETWORKS FOUND` |
| Tap a network | Joined one: toast `ALREADY CONNECTED`. A LOCK network whose name is in SAVED joins with no password; if that fails, toast `SAVED PASSWORD FAILED, TYPE IT` and the password keyboard opens. Another LOCK network: password keyboard (8 to 63 characters), then join. Without LOCK: join at once | While a join or forget runs: toast `PLEASE WAIT`. Result: toast `CONNECTED TO <name>` or `FAILED: <nmcli's message>`, cut to 50 characters |
| SAVED list | The Pi's saved Wi-Fi profiles, each with FORGET. NetworkManager normally rejoins them by itself; the console does not control that (`sysops.wifi_saved`) | Empty: `NONE SAVED` |
| Tap a saved network | Question `FORGET <name>?` with FORGET and KEEP; FORGET deletes the profile (`sudo -n nmcli connection delete id`) | Toast `FORGOT <name>` or `FAILED: ...` |

### BLUETOOTH (`screens/bluetooth.py`)

| Control or readout | What it does | Limits and messages |
|---|---|---|
| Help line | `PUT THE CONTROLLER OR SPEAKER IN PAIRING MODE, THEN SCAN` | |
| SCAN | Listens for 10 s (`SCAN_S`). The header counts up while the scan runs, `SCANNING 0 S`, on the menu's own clock, so it can read a little past 10 (`bluetooth.py` `update`) | One job at a time: toast `PLEASE WAIT` |
| MY DEVICES | Paired devices: name, kind (`CONTROLLER`, `SPEAKER`, `OTHER`), `CONNECTED` or `PAIRED` | Empty: `NONE YET`. No limit on how many |
| FOUND | After the first SCAN on this visit: every unpaired device the Pi's Bluetooth knows, including ones from earlier scans, with `PAIR`; refreshed after each action (`sysops.bt_scan` -> `bt_devices`; `BluetoothScreen.show`) | `TAP SCAN` before a scan, `NOTHING NEW FOUND` after an empty one |
| Tap a FOUND device | Pair, trust and connect in one go | Toast `PAIRED <name>` or `FAILED: ...` |
| Tap a MY DEVICES row | Selects it (outline); a bar appears: CONNECT or DISCONNECT, FORGET, and its name | |
| CONNECT / DISCONNECT | `sudo -n bluetoothctl connect/disconnect <mac>`; success only when the exit code is 0 and the output has no "fail" (`sysops._bt_verb`) | Toast `CONNECTED <name>`, `DISCONNECTED <name>` or `FAILED: ...` |
| FORGET | Question `FORGET <name>?`, then `sudo -n bluetoothctl remove <mac>` | Toast `FORGOT <name>`, or `FAILED: <reason>` / `FAILED` (`bluetooth.py` `act`, `failed`) |

Kind: `SPEAKER` for an icon starting `audio`, `headset` or `headphone`, or Bluetooth major class 4; `CONTROLLER` for an icon starting `input-gaming`, or major class 5 with minor class 1 or 2; else `OTHER` (`sysops._kind`).

### PASSWORD (`screens/password.py`)

The login user, shown under the header (fixed in the code). CHANGE PASSWORD opens a password keyboard (`NEW PASSWORD`, 4 to 64 characters), then a second one (`NEW PASSWORD AGAIN`). Different: toast `PASSWORDS DO NOT MATCH`, nothing sent. The same: status `CHANGING`, then `sudo -n chpasswd`, and toast `PASSWORD CHANGED` or `NOT CHANGED: <reason>`. A colon is refused as soon as the first entry is done: toast `NO COLON ( : ) IN A PASSWORD`, and a fresh NEW PASSWORD keyboard opens (`programs/system/screens/password.py` `PasswordScreen.ask_again`). `sysops.set_password` still refuses a colon or a non-printable character before anything is sent. While a change runs: `PLEASE WAIT`.

### LEDS (`screens/leds.py`)

Two columns, ENGINE BAY and GESTURAL, each with `SAVED SETTINGS` or `NOT SET UP YET, DEFAULTS SHOWN`. A value opens the number keypad; DONE saves at once into that console's own `settings.json` (toast `SAVED`, or `SAVE FAILED`). Footer: `APPLIES WHEN THE CONSOLE STARTS`.

The first change for an Engine Bay that is not set up asks first: `SAVES ALL DEFAULTS, COLOR ORDER GRB, SKIPS ITS OWN LED SETUP`, with CONTINUE and KEEP. KEEP writes nothing. The question is not asked again once Engine Bay's `settings.json` exists, and Gestural is never asked (`programs/system/screens/leds.py` `FIRST_SAVE_Q`, `OWN_SETUP`, `LedsScreen.edit`).

| Row | Engine Bay | Gestural | Range |
|---|---|---|---|
| LED COUNT | yes (default 565) | yes (default 300) | 1 to 2709 (`MAX_LED_COUNT`) |
| SUPPLY LIMIT | yes (default 5600 mA) | yes (default 7500 mA) | 500 to 8000 mA |
| MAX BRIGHTNESS | yes (default 255): a ceiling on Engine Bay's own brightness | `SET WITH ITS MASTER FADER` (no saved brightness) | 0 to 255 |

Only these two consoles; the others are set up from inside themselves.

### SCREEN + VOLUME (`screens/display_audio.py`)

| Row | Steps | Range | Where it goes |
|---|---|---|---|
| SCREEN BRIGHTNESS - / + | 10 % | 20 to 100 % | Applied to this menu at once; saved in `<state root>/system/display.json`; the picker and the consoles read it when they start. Toast `BRIGHTNESS NOT SAVED` if the write fails |
| VOLUME - / + | 5 % | 0 to 100 % | `wpctl set-volume @DEFAULT_AUDIO_SINK@ n%`, one command at a time (the last value wins). `LOADING` until read; `UNAVAILABLE` when it cannot be read. A tap while it still reads `LOADING` gives the toast `VOLUME UNAVAILABLE`; a failed set's toast is the command's message, upper case, cut to 60 characters (`display_audio.py` `step_volume`, `say`) |

A tap past either end does nothing.

### GAMES (`screens/games.py`, `games_data.py`)

| View | What it shows | Controls |
|---|---|---|
| Systems | NINTENDO, SUPER NINTENDO, SEGA GENESIS, GAME BOY ADVANCE, each with `n GAMES`, `1 GAME` or `NO GAMES YET` | Tap a system; BACK TO MENU |
| List | The system's name; hint `SCROLL FOR MORE, TAP A GAME TO PLAY` or `TAP A GAME TO PLAY`; bands of up to two columns of ten, each with a heading; a scroll bar when it scrolls | Drag or flick to scroll (springs back past the ends); tap a game; BACK TO SYSTEMS |
| Empty list | `NO GAMES YET` and `PUT ROM FILES IN <folder>` | BACK TO SYSTEMS |

- Folders: `~/roms/nes`, `snes`, `genesis`, `gba` (or `$MULTI_ROM_ROOT/<id>`). Files: `.nes`; `.sfc`, `.smc`; `.md`, `.bin`, `.gen`; `.gba`; and `.zip` for all.
- `order.txt` in a folder: `## NAME` starts a section (a short section can share a band with the next), `#` lines are comments, other lines are titles (file names without the extension, any case). Titles before any `##` form a section headed `ALL GAMES` (`games_data.bands`, `read_order`). Listed games come first by section; the rest follow A to Z under `MORE GAMES` (or `ALL GAMES` when no order.txt title matches a file). A section of more than ten is labelled `NAME: a TO b OF n` (`games_data._label`; `screens/games.py` `ascii_text` turns its dot into `: `).
- A long title shrinks from 30 px to 24 px, then ends in `...`.
- A drag over 12 px never starts a game. A tap starts a game only if the finger lifts on the row it pressed (`screens/games.py` `handle`).
- Tapping a game: exit 44 with exec.json running `/usr/bin/retroarch --config ~/retroarch/retroarch.cfg -L /usr/lib/aarch64-linux-gnu/libretro/<core>_libretro.so <rom>` (`games_data.launch_argv`), in the ROM folder, with `XDG_RUNTIME_DIR=/run/user/1000` (`screens/games.py` `GamesScreen.launch`, `ENV`), plus the touch keymap sidecar when `/opt/led-controller/tools/touch_keymap.py` exists (`games_data.bridge_argv`). When RetroArch exits, the menu reopens on GAMES, on the same list at the same scroll, once (`screens/games.py` `on_enter`, `state.pop("games")`).

### VERSION (`screens/version.py`)

COMMIT and DEPLOYED (from `deploy-manifest.json` in the installed package), IMAGE (the first 12 characters of `image-manifest.json`'s image or commit), HOSTNAME, IP ADDRESS (IPv4 addresses when there are any, else the IPv6 ones, else `NONE`; `version.py` `ips_text`), UPTIME (`n DAYS  h H  m MIN`). Read each time the screen opens; `LOADING` until then; `UNKNOWN` for anything missing. A long value is cut with `...` (`version.py` `fit`).

### OLD APP (`screens/oldapp.py`)

The line `THE OLD LED APP RUNS UNTIL YOU TAP THE TOP LEFT CORNER 4 TIMES.` and START OLD APP, or a grey `NOT INSTALLED` that takes no taps when `/opt/led-controller/run-old-app.sh` is missing (checked each time the screen opens and again on the tap). START OLD APP: exit 44 with exec.json for that script, plus the `multi.tapwatch` sidecar that ends it on the corner code; then the menu reopens on OLD APP.

### POWER (`screens/power.py`)

| Button | Question | CONFIRM runs | Toast |
|---|---|---|---|
| RESTART CONSOLE | `RESTART THE CONSOLE PROGRAMS?` | `sudo -n systemctl restart multi_console.service` | `RESTARTING THE CONSOLE` |
| REBOOT | `REBOOT THE PI?` | `sudo -n systemctl reboot` | `REBOOTING` |
| POWER OFF | `POWER OFF THE PI? IT STAYS OFF UNTIL THE POWER IS CYCLED.` | `sudo -n systemctl poweroff` | `POWERING OFF` |

An action only arms (it turns blue and the question appears with CONFIRM and CANCEL). CANCEL, another action, or leaving the screen disarms it (`power.py` `on_leave`). A failure shows the command's message as a toast.

## What the videos cover

1. **Home (1:05):** the four corner taps in Studio, the tiles, BACK, and EXIT TO STUDIO.
2. **Wi-Fi (2a-2c):** the status line and both lists, SCAN (a second tap while it runs is ignored), joining an open network (a second join is refused with PLEASE WAIT); a password keyboard with too short, SHOW, HIDE, CLEAR and CANCEL, a wrong password, the right one, and a saved network that rejoins with no password; FORGET, with KEEP first.
3. **Bluetooth (3a-3b):** SCAN with its count and PLEASE WAIT, pairing two devices; select, DISCONNECT, CONNECT, FORGET (KEEP, then FORGET again to confirm).
4. **Password (4):** too short, mismatch, CANCEL, a colon refused, changed.
5. **LEDS (5a-5b):** LED COUNT for Engine Bay (the first-change question, a range refusal, CLEAR, saved, and its start with 300 of 565 LEDs lit); MAX BRIGHTNESS and SUPPLY LIMIT, with the amber POWER LIMIT label.
6. **Screen brightness and volume (6):** both ends of each, and the level the consoles start with.
7. **Games (7a-7b):** systems and lists, order.txt bands, scrolling, starting a game and coming back to the list once; an empty system, a short list, a drag, BACK.
8. **VERSION and OLD APP (8):** the rows; OLD APP not installed, then installed; START OLD APP, and the four corner taps that bring the menu back.
9. **POWER (9):** arming an action, CANCEL, switching action, leaving clears it, RESTART CONSOLE and REBOOT confirmed.

Shown in words only, not filmed: the `UNAVAILABLE` volume (the stand-in always answers), `NO WI-FI ADAPTER`, `SCAN FAILED`, `SAVED PASSWORD FAILED, TYPE IT`, a failed Bluetooth FORGET, `COMING SOON` and `<TILE> FAILED` on home (no tile is missing or broken), `SAVE FAILED` and `BRIGHTNESS NOT SAVED` (the disk never fails in the videos), POWER OFF confirmed (the same path as RESTART CONSOLE and REBOOT, which are filmed), and anything after a real restart, reboot or power off.
