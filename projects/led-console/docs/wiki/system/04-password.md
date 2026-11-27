# System menu 4: Changing the password

Video: [04-password.mp4](https://github.com/bottobot/ResumeDash/releases/download/led-console-v1.0/system-04-password.mp4) (1:31) · [captions](../../videos/system/04-password.srt) · [script](../../videos/system/04-password.md)

| Part | File | Length |
|---|---|---|
| 4 | [04-password.mp4](https://github.com/bottobot/ResumeDash/releases/download/led-console-v1.0/system-04-password.mp4) | 1:31 |

PASSWORD sets the password for logging in to the Pi itself, as its login user. The kiosk's own screens never ask for it. The new password is typed twice and handed to `sudo -n chpasswd`; in the video a stand-in Pi answers, and the label over the LED STRIP band shows the last command that changes something (reads are hidden).

## Steps
1. Tap PASSWORD. It is always for the Pi's login user, the one named under the header.
2. Tap CHANGE PASSWORD. A password keyboard opens: `NEW PASSWORD`.
3. Type `abc`, then tap DONE. Refused: at least 4 characters (toast `AT LEAST 4 CHARACTERS`). The keyboard stays open.
4. Type one more letter, then tap DONE. A second keyboard asks again, `NEW PASSWORD AGAIN`, to catch a typing slip.
5. Type `abce`, then tap DONE. Toast `PASSWORDS DO NOT MATCH`: they differ, so nothing is changed, and you are back at PASSWORD.
6. Tap CHANGE PASSWORD.
7. Tap CANCEL. CANCEL closes it; nothing is changed.
8. Tap CHANGE PASSWORD.
9. Type `ab:cd`. The colon is on the `123` page.
10. Tap DONE. Refused at once: toast `NO COLON ( : ) IN A PASSWORD`. A fresh NEW PASSWORD keyboard opens. Nothing is sent, and `CHANGING` never shows.
11. Type `harbour`, then tap DONE.
12. Type `harbour` again, then tap DONE. The screen reads `CHANGING` while the Pi works, then the toast `PASSWORD CHANGED`. The label shows the command the stand-in Pi ran. The old password no longer works for logging in. The kiosk's screens never ask for it; logging in to the Pi does.

## Reference

| Control | Where | What it does | Limits |
|---|---|---|---|
| USER (the login name) | Under the header | The login user that changes (fixed in the code) | |
| CHANGE PASSWORD | Under it | Opens the two keyboards | PLEASE WAIT while a change runs |
| Password keyboard | Full screen | Letters, `shift`, `123` (digits and symbols), `space`, `backspace`, `clear` (empties the field in one tap), `show`/`hide`, `done`, `cancel` | 4 to 64 characters |

## Good to know
- CANCEL on either keyboard ends the change with nothing sent.
- A colon is refused as soon as the first entry is done: toast `NO COLON ( : ) IN A PASSWORD`, and a fresh NEW PASSWORD keyboard opens (`programs/system/screens/password.py` `PasswordScreen.ask_again`).
- `multi/sysops.py` `set_password` still refuses a colon and any non-printable character before running anything; `chpasswd` reads `user:password`, so a colon would break it.
- Failures from the Pi show as `NOT CHANGED: <reason>`, with the reason cut to 60 characters; an exception shows `NOT CHANGED: error` (`PasswordScreen.done`, `failed`).
