# System menu 2: Wi-Fi

| Part | Topic | File | Length |
|---|---|---|---|
| 2a | What the screen shows, SCAN, joining an open network | [02a-wifi-join.mp4](https://github.com/bottobot/ResumeDash/releases/download/led-console-v1.0/system-02a-wifi-join.mp4) · [captions](../../videos/system/02a-wifi-join.srt) · [script](../../videos/system/02a-wifi-join.md) | 1:14 |
| 2b | A network with a password | [02b-wifi-password.mp4](https://github.com/bottobot/ResumeDash/releases/download/led-console-v1.0/system-02b-wifi-password.mp4) · [captions](../../videos/system/02b-wifi-password.srt) · [script](../../videos/system/02b-wifi-password.md) | 1:40 |
| 2c | Forgetting a saved network | [02c-wifi-forget.mp4](https://github.com/bottobot/ResumeDash/releases/download/led-console-v1.0/system-02c-wifi-forget.mp4) · [captions](../../videos/system/02c-wifi-forget.srt) · [script](../../videos/system/02c-wifi-forget.md) | 0:55 |

WI-FI joins the kiosk to a network, for the phone remote and for software updates. It shows which network the kiosk is on and the address it has there, and it forgets networks it should no longer join. Every command goes to the Pi's NetworkManager through `nmcli`. In the videos a stand-in Pi answers (see the [index](README.md)): the networks, names and addresses are invented. The address shown is one in 192.0.2.0/24 for each network (on HomeNet, 192.0.2.46), so it changes when the kiosk joins another (`tools/demo_videos/system_driver.py` `SAMPLE_IPS`). The label over the LED STRIP band shows the last command that changes something (reads are hidden).

## 2a: Scanning and joining
1. Tap WI-FI. It scans for networks as it opens (the heading reads `NETWORKS   SCANNING`). The green line in the header is the network the kiosk has joined, HomeNet here, with its address. NETWORKS lists the networks nearby: the joined one first, then the strongest. `LOCK` means it needs a password; the bars show the signal out of 4. SAVED lists the networks the Pi remembers. The networks, names and addresses here are invented.
2. Tap SCAN. The heading reads `NETWORKS   SCANNING` until the scan is done, then goes back to `NETWORKS`.
3. Tap SCAN again meanwhile. It is ignored while a scan runs: no message, no second scan. A network that has come into range shows up when the scan is done.
4. Tap HomeNet. It is already joined: toast `ALREADY CONNECTED`, and nothing to do.
5. Tap Cafe Free WiFi, a network without LOCK. The header reads `CONNECTING TO ...`.
6. Tap another network at once. It is refused: toast `PLEASE WAIT`, one job at a time. The first join carries on. Cafe has no LOCK, so no password is asked. When the join is done, toast `CONNECTED TO ...`, the green line names the new network, CONNECTED moves to its row, and it joins SAVED. Joining is for when the kiosk moves or the router changes.

## 2b: A network with a password
1. Tap WI-FI. The networks, names and addresses here are invented.
2. Tap Neighbour Net, a LOCK network. A keyboard opens, titled `PASSWORD FOR Neighbour Net`.
3. Type `lantern`, then tap DONE. Refused: Wi-Fi passwords are 8 to 63 characters (toast `AT LEAST 8 CHARACTERS`), and the keyboard stays. Stars hide what you type.
4. Tap SHOW. Now it is readable.
5. Tap HIDE. The stars are back.
6. Tap CLEAR. The field is empty, in one tap.
7. Tap CANCEL. The keyboard goes; nothing is joined, and the kiosk is still on HomeNet.
8. Tap Neighbour Net.
9. Type a wrong password.
10. Tap DONE. It tries: the header reads `CONNECTING TO ...`, then the toast `FAILED: <the Pi's own reason>`. The kiosk stays on HomeNet.
11. Tap Neighbour Net.
12. Type the right password.
13. Tap DONE. Joined, and saved for next time.
14. Tap HomeNet, to switch back. HomeNet is saved, so no password is asked. It rejoins with its own address.

## 2c: Forgetting
1. Tap WI-FI. HomeNet is joined, and it is saved.
2. Tap HomeNet under SAVED. It asks first: `FORGET HomeNet?`, with FORGET and KEEP.
3. Tap KEEP. Nothing changes.
4. Tap HomeNet again.
5. Tap FORGET. The Pi deletes the saved profile, so it is gone from SAVED. It was the joined network, so the kiosk is now off it: the header reads `NOT CONNECTED`. Do this at the kiosk: the phone remote drops too. HomeNet is still nearby and still listed under NETWORKS; to join it again, tap it and type its password. Use FORGET for a network the kiosk should never join again.

## Reference

| Control | Where | What it does | Range, messages |
|---|---|---|---|
| Status line | Header, right of WI-FI | Joined network and address; `CONNECTING TO`; `NOT CONNECTED`; `NO WI-FI ADAPTER` | Names shortened to 24 characters (21 + `...`) |
| SCAN | Top right | `sudo -n nmcli -t -f IN-USE,SSID,SIGNAL,SECURITY dev wifi list --rescan yes` (30 s timeout); also runs when the screen opens | A second SCAN while one runs is ignored. `SCAN FAILED` only when the scan raises an error; a command that cannot run, times out or fails shows `NO NETWORKS FOUND` |
| NETWORKS | Left list | Tap to join; the joined network is first, then by signal | `SCANNING`, `NO NETWORKS FOUND` when empty |
| SAVED | Right list | Tap to forget (with a question) | `NONE SAVED` when empty |
| Password keyboard | Full screen | Keys on screen are lower case: `show`/`hide`, `clear`, `cancel`, `done`, `shift`, `123` (digits and every printable symbol; `ABC` goes back), `space`, `backspace` | 8 to 63 characters. Under 8, DONE shows toast `AT LEAST 8 CHARACTERS` and the keyboard stays. At 63, further keys are refused and the field shows `FULL` until the next key |
| Question | Middle | FORGET or KEEP | Takes every tap while shown |

## Good to know
- One job at a time: a join or forget under way refuses the next tap with PLEASE WAIT (`WifiScreen.busy`). A second SCAN is simply ignored. SCAN still works during a join, and a network can be tapped while a scan runs (`WifiScreen.scan`, `pick`).
- The status line and SAVED refresh after every join or forget (`WifiScreen.refresh`).
- Joining with a password runs `sudo -n nmcli dev wifi connect <name> [password <password>]`, with no password for an open or a saved network (`sysops.wifi_connect`). The password is never shown in the videos' label (masked).
- A saved LOCK network joins with no password. If that fails, toast `SAVED PASSWORD FAILED, TYPE IT`, and the password keyboard opens (`WifiScreen.pick`, `ask_password`, `saved_finished`).
- What NetworkManager does to the old connection while a join fails is the Pi's business; the stand-in keeps the old one.
- Names show printable ASCII only; other characters become `?` (`clean`).
- `FAILED: <message>` is cut to 50 characters (`WifiScreen.finished`, `clean(msg, 50)`).
- Forgetting the joined network takes the kiosk off it, and the phone remote drops with it, so do it at the kiosk (`WifiScreen.finished`).
