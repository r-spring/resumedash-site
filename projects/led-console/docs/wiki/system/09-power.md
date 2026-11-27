# System menu 9: Restart, reboot and power off

Video: [09-power.mp4](https://github.com/bottobot/ResumeDash/releases/download/led-console-v1.0/system-09-power.mp4) (1:17) · [captions](../../videos/system/09-power.srt) · [script](../../videos/system/09-power.md)

| Part | File | Length |
|---|---|---|
| 9 | [09-power.mp4](https://github.com/bottobot/ResumeDash/releases/download/led-console-v1.0/system-09-power.mp4) | 1:17 |

POWER restarts the console programs, reboots the Pi, or switches it off. Each takes two taps: the action, then CONFIRM.

## Steps
1. Tap POWER. Three buttons: RESTART CONSOLE, REBOOT, POWER OFF. A stand-in Pi answers here; the label shows any command sent, and none has been sent yet.
2. Tap REBOOT. Nothing happens yet: it turns blue, and the question `REBOOT THE PI?` appears with CONFIRM REBOOT and CANCEL.
3. Tap CANCEL. The question goes; nothing was sent.
4. Tap POWER OFF. It asks `POWER OFF THE PI? IT STAYS OFF UNTIL THE POWER IS CYCLED.` Once off, only cutting and restoring the power starts it again.
5. Tap RESTART CONSOLE instead. Another action replaces the question.
6. Tap BACK. Leaving POWER clears the question.
7. Tap POWER again. Nothing is armed.
8. Tap RESTART CONSOLE.
9. Tap CONFIRM RESTART CONSOLE: toast `RESTARTING THE CONSOLE`, and the request goes to the Pi. On the kiosk the console programs restart, back on the console the kiosk starts with. In the video the stand-in Pi only records the request.
10. Tap REBOOT.
11. Tap CONFIRM REBOOT: toast `REBOOTING`. The Pi restarts, then the consoles start again.

## Reference

| Button | Question | CONFIRM sends | Toast (10 s) |
|---|---|---|---|
| RESTART CONSOLE | `RESTART THE CONSOLE PROGRAMS?` | `sudo -n systemctl restart multi_console.service` | `RESTARTING THE CONSOLE` |
| REBOOT | `REBOOT THE PI?` | `sudo -n systemctl reboot` | `REBOOTING` |
| POWER OFF | `POWER OFF THE PI? IT STAYS OFF UNTIL THE POWER IS CYCLED.` | `sudo -n systemctl poweroff` | `POWERING OFF` |

## Good to know
- Use RESTART CONSOLE when the screen misbehaves; REBOOT if that does not help.
- The console the kiosk comes back to after a restart is the launcher's saved default: the last console chosen in the picker, or a remote switch to a console that ran for 3 s (`launcher.py` `load_active`, lines 97-102, `switch` and `_wait`).
- A command that fails shows its message as a toast (`PowerScreen.done`, `failed`). A command that succeeds usually ends the menu before any answer comes back.
- Leaving POWER (BACK) clears an armed question: POWER again shows nothing armed (`power.py` `on_leave`, line 77).
- Every command runs as `sudo -n`, so a sudo that would ask for a password fails at once and its message becomes the toast (`multi/sysops.py` `SUDO`, line 18; `_systemctl`, `restart_console`, `reboot`, `poweroff`, lines 249-262).
- The video confirms REBOOT and RESTART CONSOLE. POWER OFF takes the same path (`PowerScreen.run`) with the command above, but is not confirmed in the video.
