# System menu 8: VERSION and OLD APP

Video: [08-version-oldapp.mp4](https://github.com/bottobot/ResumeDash/releases/download/led-console-v1.0/system-08-version-oldapp.mp4) (1:26) · [captions](../../videos/system/08-version-oldapp.srt) · [script](../../videos/system/08-version-oldapp.md)

| Part | File | Length |
|---|---|---|
| 8 | [08-version-oldapp.mp4](https://github.com/bottobot/ResumeDash/releases/download/led-console-v1.0/system-08-version-oldapp.mp4) | 1:26 |

VERSION tells you which software the kiosk runs and how to reach it, for reporting a problem. OLD APP hands the screen and strip to the LED program the kiosk had before the consoles, until four taps in the top-left corner bring the menu back.

## Steps
1. Tap VERSION. The values are read each time the screen opens (`LOADING` until then). In the video they are sample values from a stand-in Pi: the hostname `led-kiosk`, the address `192.0.2.46` and the uptime `3 DAYS  4 H  12 MIN` are invented. COMMIT and DEPLOYED are the last software update sent to the Pi. IMAGE is the SD card image it was first built from. HOSTNAME and IP ADDRESS tell you how to reach it on the network. UPTIME is how long since the Pi last started. Quote COMMIT when you report a problem.
2. Tap BACK.
3. Tap OLD APP. It runs the LED program the kiosk had before the consoles. Where the old app is not installed, as in the videos, the button is grey and reads `NOT INSTALLED`.
4. Tap NOT INSTALLED. Nothing happens: the screen stays as it is. Now the same, on a kiosk where the old app is installed.
5. Tap BACK.
6. Tap OLD APP. The screen says `THE OLD LED APP RUNS UNTIL YOU TAP THE TOP LEFT CORNER 4 TIMES.` Read this first: the way back is four taps, top left.
7. Tap START OLD APP. The menu closes and asks the launcher to run the old app (exit code 44), with a watcher beside it (`multi.tapwatch`) that counts the four corner taps. In the video this panel is the video's: the old app is not run on this PC. After the corner taps the menu comes back, on OLD APP.

## Reference

| Row | Where it comes from | Shown as |
|---|---|---|
| COMMIT | `deploy-manifest.json` in the installed package | The commit, in full when it fits, else cut with `...` |
| DEPLOYED | the same file | Date and time of the deploy |
| IMAGE | `image-manifest.json` | First 12 characters of its image name or commit |
| HOSTNAME | the Pi's host name | `led-kiosk` in the videos |
| IP ADDRESS | `hostname -I` | IPv4 addresses when there are any, else the IPv6 ones, else `NONE` (`version.py` `ips_text`) |
| UPTIME | `/proc/uptime` | `n DAYS  h H  m MIN` |

| Control | Where | What it does |
|---|---|---|
| START OLD APP | OLD APP screen | Exit 44 to the old app; back to OLD APP when it ends |
| NOT INSTALLED | the same place, grey | Nothing |

## Good to know
- Anything missing reads `UNKNOWN`, and a long value ends in `...` (`screens/version.py`; COMMIT is shown in full when it fits, `version.py` `fit`).
- The installed check runs every time the OLD APP screen opens and again on the tap (`OldAppScreen.on_enter`, `launch`).
- In the video the old app is shown as installed, and it is never run.
- The old app's corner watcher ignores FLIP SCREEN. It reads raw panel coordinates, so on a panel mounted upside down its four taps land at the panel's top left, which is the person's bottom right, while OLD APP's own line names the top left corner. This has not been checked on a kiosk (`multi/tapwatch.py`, no flip, `CornerCode(SIZE)` at line 157; `screens/oldapp.py` `INFO`, line 18).
