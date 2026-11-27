# System menu 3: Bluetooth

| Part | Topic | File | Length |
|---|---|---|---|
| 3a | Scanning and pairing | [03a-bluetooth-pair.mp4](https://github.com/bottobot/ResumeDash/releases/download/led-console-v1.0/system-03a-bluetooth-pair.mp4) · [captions](../../videos/system/03a-bluetooth-pair.srt) · [script](../../videos/system/03a-bluetooth-pair.md) | 1:02 |
| 3b | Disconnect, connect, forget | [03b-bluetooth-manage.mp4](https://github.com/bottobot/ResumeDash/releases/download/led-console-v1.0/system-03b-bluetooth-manage.mp4) · [captions](../../videos/system/03b-bluetooth-manage.srt) · [script](../../videos/system/03b-bluetooth-manage.md) | 1:11 |

BLUETOOTH connects game controllers and speakers to the kiosk. Every command goes to the Pi's BlueZ through `sudo -n bluetoothctl`, one at a time. In the videos a stand-in Pi answers with three pretend devices (a controller, a speaker and a remote), all invented; the label over the LED STRIP band shows the last command that changes something (reads are hidden).

## 3a: Scanning and pairing
1. Tap BLUETOOTH. MY DEVICES lists the paired devices: `NONE YET` at first. FOUND says `TAP SCAN`. First, put the controller or speaker in pairing mode (the screen says so under the header).
2. Tap SCAN. It listens for 10 seconds, counting up in the header (`SCANNING 0 S`), and FOUND fills in after.
3. Tap SCAN again meanwhile. It is refused: toast `PLEASE WAIT`, one job at a time. The first scan carries on. The devices here are invented, and the label shows the command sent. FOUND shows what is nearby, with what kind of device each one is.
4. Tap 8BitDo Pro 2 under FOUND. The Pi pairs, trusts and connects it in one go, and the header reads `PAIRING <name>`. It moves to MY DEVICES as a connected controller, with toast `PAIRED <name>`. It is trusted too, so it may reconnect by itself later.
5. Tap the speaker, JBL Flip 6. There is no limit on how many devices can be connected.

## 3b: Disconnect, connect, forget
1. Tap BLUETOOTH. Two paired devices, both connected. The devices are invented.
2. Tap a device in MY DEVICES (JBL Flip 6 in the video). It gets an outline, and a bar appears at the bottom with its own buttons: DISCONNECT (or CONNECT), FORGET, and its name.
3. Tap DISCONNECT. It reads `PAIRED`, not connected: the Pi lets it go but remembers it. A speaker stops playing; a controller stops working. The button now offers CONNECT. The label shows the command sent.
4. Tap CONNECT. Connected again, with no pairing needed.
5. Tap FORGET. It asks first: `FORGET <name>?`.
6. Tap KEEP. Nothing changes.
7. Tap FORGET.
8. Tap FORGET again to confirm. The device is gone from MY DEVICES, and the Pi no longer knows it. To use it again: pairing mode, SCAN, and pair it afresh. Use FORGET for a device given away, or one that will not connect.

## Reference

| Control | Where | What it does | Messages |
|---|---|---|---|
| SCAN | Top right | Listens 10 s (`SCAN_S`); the header counts up while the scan runs, on the menu's own clock, so it can read a little past 10 (`bluetooth.py` `update`) | `SCANNING n S` in the header |
| MY DEVICES | Left list | Paired devices; tap to select | `NONE YET` |
| FOUND | Right list | Unpaired devices the Pi's Bluetooth knows (see Good to know); tap to pair | `TAP SCAN`, `NOTHING NEW FOUND` |
| CONNECT / DISCONNECT | Bottom bar, for the selected device | `sudo -n bluetoothctl connect` / `disconnect`; success only when the exit code is 0 and the output has no "fail" | `CONNECTED <name>`, `DISCONNECTED <name>`, `FAILED: ...` |
| FORGET | Bottom bar | Question, then `sudo -n bluetoothctl remove` | `FORGOT <name>`, or `FAILED: <reason>` / `FAILED` |

## Good to know
- One job at a time: any tap that would start a second one shows PLEASE WAIT (`BluetoothScreen.begin`). FORGET counts too while a job runs; selecting a device is still allowed while busy (`ask_forget`, `select`).
- Kind comes from the device's icon or Bluetooth class (`multi/sysops.py` `_kind`): `SPEAKER` for an icon starting `audio`, `headset` or `headphone`, or major class 4; `CONTROLLER` for an icon starting `input-gaming`, or major class 5 with minor class 1 or 2; everything else is `OTHER` (the stand-in's TV remote).
- Pairing also trusts the device. In BlueZ, trust means the device may connect again without being asked (`sysops.bt_pair`).
- FOUND starts empty on every visit and shows `TAP SCAN` until the first scan of that visit. After it, FOUND lists every unpaired device the Pi's Bluetooth knows, including ones from earlier scans, refreshed after each action (`sysops.bt_scan` -> `bt_devices`; `BluetoothScreen.show`). A new screen is built each time the tile is tapped (`HomeScreen.open`).
- A failed FORGET shows `FAILED: <reason>`, or `FAILED` alone (`bluetooth.py` `act`, `failed`).
- Where sound goes once a speaker is connected is up to the Pi's audio system.
