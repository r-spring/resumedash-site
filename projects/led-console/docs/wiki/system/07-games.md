# System menu 7: Games

| Part | Topic | File | Length |
|---|---|---|---|
| 7a | Picking and starting a game | [07a-games-play.mp4](https://github.com/bottobot/ResumeDash/releases/download/led-console-v1.0/system-07a-games-play.mp4) · [captions](../../videos/system/07a-games-play.srt) · [script](../../videos/system/07a-games-play.md) | 1:14 |
| 7b | Empty folders, drags and the way out | [07b-games-empty-and-back.mp4](https://github.com/bottobot/ResumeDash/releases/download/led-console-v1.0/system-07b-games-empty-and-back.mp4) · [captions](../../videos/system/07b-games-empty-and-back.srt) · [script](../../videos/system/07b-games-empty-and-back.md) | 0:55 |

GAMES starts a retro game. The menu lists the game files in four folders on the Pi, one per system. Tapping a game closes the menu and hands the game to the launcher, which runs RetroArch with it. When the game ends, the menu comes back on the same list, once. In the videos the game files are samples with invented titles, and RetroArch is never started.

## 7a: Picking and starting a game
1. Tap GAMES. One row per system, with how many games it has: NINTENDO, SUPER NINTENDO, SEGA GENESIS, GAME BOY ADVANCE. The games here are samples with invented names.
2. Tap NINTENDO. Its games are numbered, ten to a column. A file called `order.txt` can put favourites in a band first: a line `## BEST FOR TWO` names the band. Every other game follows, A to Z, under `MORE GAMES: 1 TO 20 OF 20`.
3. Drag the list up. More games are below; the thin bar at the right shows where you are.
4. Tap YETI SKI. The menu closes and hands the game to the launcher (exit code 44): exec.json asks it to run `retroarch ... -L <core> <game file>`. In the video the game is not run. On the kiosk, RetroArch plays it. Quit it, and the menu comes back at the same list, scrolled to where you left it.
5. Tap BACK TO SYSTEMS.
6. Tap BACK TO MENU.
7. Tap GAMES. It opens on the systems: the list was kept only once.

## 7b: Empty folders, drags and the way out
1. Tap GAMES. The games here are samples with invented names. GAME BOY ADVANCE has none yet: it reads `NO GAMES YET`.
2. Tap GAME BOY ADVANCE. It says `PUT ROM FILES IN` and names the folder to copy games into: `~/roms/gba`. The system's own game files, or `.zip` files, appear the next time it opens.
3. Tap BACK TO SYSTEMS.
4. Tap SUPER NINTENDO. A short list does not scroll, so the hint just says `TAP A GAME TO PLAY`.
5. Drag MEGA KART down, then let go. A drag never starts a game; the list springs back.
6. Tap BACK TO SYSTEMS.
7. Tap BACK TO MENU. Back at the tiles.

## Reference

| Thing | Where | What it does | Notes |
|---|---|---|---|
| System rows | Systems view | Open that system's list | `n GAMES`, `1 GAME`, `NO GAMES YET` |
| BACK TO MENU | Bottom bar, systems view | Back to the tiles | |
| Game rows | List view | Start the game (exit 44) | A drag over 12 px never starts one. A tap starts the game only if the finger lifts on the row it pressed (`screens/games.py` `handle`) |
| Scroll bar | Right edge | Where you are in a long list | Only when it scrolls |
| BACK TO SYSTEMS | Bottom bar, list view | Back to the systems | |

| System | Folder | File types |
|---|---|---|
| NINTENDO | `~/roms/nes` | `.nes`, `.zip` |
| SUPER NINTENDO | `~/roms/snes` | `.sfc`, `.smc`, `.zip` |
| SEGA GENESIS | `~/roms/genesis` | `.md`, `.bin`, `.gen`, `.zip` |
| GAME BOY ADVANCE | `~/roms/gba` | `.gba`, `.zip` |

## Good to know
- `order.txt`: a line `## NAME` starts a section (a short section can share a band with the next). Lines starting `#` are comments. Every other line is a game title: its file name without the extension, in any capitals. Titles before any `##` form a section headed `ALL GAMES`. Titles with no matching file are skipped (`games_data.bands`, `read_order`, `rom_entries`).
- A section of more than ten games is labelled `NAME: a TO b OF n`. The code builds `NAME · a TO b OF n` (`games_data._label`), and `screens/games.py` `ascii_text` turns the dot into `: `.
- Long titles shrink from 30 px to 24 px, then end in `...` (`fit_title`).
- RetroArch runs with `~/retroarch/retroarch.cfg` (`games_data.launch_argv`), in the ROM folder, with `XDG_RUNTIME_DIR=/run/user/1000` (`screens/games.py` `GamesScreen.launch`, `ENV`). A touch-to-keys sidecar runs beside it when `/opt/led-controller/tools/touch_keymap.py` is installed (`games_data.bridge_argv`). RetroArch is not run in the videos.
- After a game, the menu opens GAMES on the kept list, once; the next visit starts at the systems (`screens/games.py` `on_enter`, `state.pop("games")`).
- The folder root can be moved with `MULTI_ROM_ROOT` (the videos do; the kiosk does not).
