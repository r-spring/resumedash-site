# System menu 6: Screen brightness and volume

Video: [06-screen-volume.mp4](https://github.com/bottobot/ResumeDash/releases/download/led-console-v1.0/system-06-screen-volume.mp4) (1:33) · [captions](../../videos/system/06-screen-volume.srt) · [script](../../videos/system/06-screen-volume.md)

| Part | File | Length |
|---|---|---|
| 6 | [06-screen-volume.mp4](https://github.com/bottobot/ResumeDash/releases/download/led-console-v1.0/system-06-screen-volume.mp4) | 1:33 |

Two settings for the kiosk itself. SCREEN BRIGHTNESS dims the touchscreen picture (in software: every program darkens its own frame). VOLUME sets the Pi's sound output, which games play through.

## Steps
1. Tap SCREEN + VOLUME.
2. Tap - three times. The whole screen, this menu included, dims at once by 10 % a tap.
3. Keep tapping -. It stops at 20 %: the screen never goes fully dark, so you can always find the + again.
4. Tap + until it stops at 100 %, full brightness.
5. Tap - five times, to 50 %. It is saved at once, and the picker and the consoles use it from their next start. Dim it for a dark room; brighten it in daylight.
6. VOLUME is the Pi's sound output, which games play through. The sound here is a stand-in Pi's, set to 90 % to start. Tap + three times: it goes up in steps of 5, to 100 % and no further.
7. Tap - once. It goes down by 5. Each tap is sent to the Pi at once (`wpctl set-volume`, shown on the label over the LED STRIP band).
8. Tap BACK.
9. Tap EXIT TO STUDIO. Studio starts at the same 50 % screen brightness, and so do the picker and every other console.

## Reference

| Control | Steps | Range | Notes |
|---|---|---|---|
| SCREEN BRIGHTNESS - / + | 10 % | 20 to 100 % | Saved in `<state root>/system/display.json`; `BRIGHTNESS NOT SAVED` if the write fails |
| VOLUME - / + | 5 % | 0 to 100 % | `LOADING` until read; `UNAVAILABLE` when it cannot be read; a tap while it still reads `LOADING` shows `VOLUME UNAVAILABLE` |

## Good to know
- Brightness is a software dimmer (`multi/dim.py` `Dimmer`): each program multiplies its frame, so it changes what you see, not the panel's backlight.
- Programs read it when they start; the System menu applies it at once because it is the one that changed it (`DisplayAudioScreen.step_brightness`). Every program uses it from its next start, Light Playground included (`programs/playground/__main__.py` `AdapterFlip`, which builds a `Dimmer` and applies it before the flip).
- Volume taps never queue up: while one command runs, later taps only change the number, and the last value is sent when the first finishes (`DisplayAudioScreen._sent`).
- A failed volume command shows its message as a toast, in upper case and cut to 60 characters (`display_audio.py` `step_volume`, `say`).
- The `UNAVAILABLE` state is not shown in the video: the stand-in always answers.
