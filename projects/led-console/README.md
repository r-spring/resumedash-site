# LED Console

A touch-screen kiosk that turns a Raspberry Pi and an addressable LED strip into a set of
light instruments. A 1920x720 touch panel runs one "console" at a time, and each console is a
different way of playing with the light:

| Console | What it is |
|---|---|
| **Studio** | A timeline light desk: build a show from blocks of effects on lanes of the strip, and loop it. |
| **Engine Bay** | A photographic control panel: a thrust lever, hue wheel, flight stick, colour sockets, knobs and zone switches. |
| **Drawn Light** | Draw on a grid and the strip follows: loops, comet paths, ripples, flip-book frames, mirror and scan. |
| **Light Playground** | Draw straight onto the strip, add effects, and set up the strip's shape. Made to be simple. |
| **Little Painter** | Drawing and colouring for small children, on the screen only (it does not drive the LEDs). |
| **Helm Desk** | A starship bridge whose levers, dials and jacks shape the light. Also takes a USB flight stick. |
| **Gestural** | A looper: record finger gestures as light, layer four loops, mix and play them back. |

A console picker switches between them, and a System menu handles Wi-Fi, Bluetooth, the
password, LED settings, screen brightness, volume, games and power.

Everything runs offline on the Pi. The LED strip (WS2812B) is driven over SPI from GPIO 10
(physical pin 19), with a power governor that keeps the strip inside your supply's rating.

## Try it without the hardware

The emulator runs the whole kiosk on a Linux PC, with the LED strip drawn in a window:

```bash
python3 -m venv .venv && .venv/bin/pip install -r requirements.txt
.venv/bin/python tools/pikiosk_emu/run.py
```

Nothing it does reaches your computer's network or system settings: the system commands the
System menu would run are fakes, and the networks and devices it shows are invented.

## Build one

The step-by-step guide, from parts to a running kiosk, is in [docs/wiki](docs/wiki/README.md),
starting with the build tutorial. Each console has its own pages, with how-to videos for every
feature (captions and scripts are in [docs/videos](docs/videos/); the video files themselves
are published separately).

## Licence

- **Software:** [PolyForm Noncommercial 1.0.0](LICENSE). Use, change and share it for any
  non-commercial purpose. Keep the copyright notice, which is how credit is required.
- **Documentation, videos and the project's own images:** [CC BY-NC 4.0](LICENSE-DOCS).
- **Commercial use** of either needs separate written permission: ask through
  https://github.com/bottobot.

Because it forbids commercial use, this is *source-available* software, free for
non-commercial use; it is not "open source" in the Open Source Initiative's sense.
Third-party libraries, the bundled fonts and the AI-generated artwork keep their own terms:
see [NOTICE](NOTICE).

Made by Robert Spring.
