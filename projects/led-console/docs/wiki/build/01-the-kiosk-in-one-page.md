# 1. The kiosk in one page

**What this chapter does:** shows the whole kiosk on one page: what it is, what it is made of, and how it behaves. It has no steps.

**What you need:** nothing. Read this page before you buy anything.

## What it is

The LED Console is a touch-screen kiosk. A Raspberry Pi 4 drives a 10.3-inch screen and an LED strip. You touch the screen to play with the light on the strip.

## What it is made of

- A Raspberry Pi 4 Model B with 4 GB of RAM.
- A microSD card. It holds the kiosk's software.
- A 10.3-inch touch screen, 1920 by 720 pixels. It takes its picture by HDMI and its touch by USB.
- One addressable LED strip. The project uses WS2812B strips. The code also names WS2811.
- An external power supply for the strip (chapter 6).
- A cooling board that plugs onto the Pi's header (chapter 7).
- Optional extras: a joystick, Bluetooth game pads and a Bluetooth speaker (chapter 8).

The Pi sends the light data to the strip over one data wire (chapter 5).

## The consoles

The kiosk has seven consoles. A console is one way of playing with the light. The kiosk runs one console at a time.

| Console | What it is |
|---|---|
| Studio | A timeline light desk: build a show from blocks of effects on lanes of the strip, and loop it. |
| Engine Bay | A photographic control panel: a thrust lever, hue wheel, flight stick, colour sockets, knobs and zone switches. |
| Drawn Light | Draw on a grid and the strip follows: loops, comet paths, ripples, flip-book frames, mirror and scan. |
| Light Playground | Draw straight onto the strip, add effects, and set up the strip's shape. Made to be simple. |
| Little Painter | Drawing and colouring for small children, on the screen only. It does not drive the LEDs. |
| Helm Desk | A starship bridge whose levers, dials and jacks shape the light. It also takes a USB flight stick. |
| Gestural | A looper: record finger gestures as light, layer four loops, mix and play them back. |

The picker switches between the consoles. The System menu holds Wi-Fi, Bluetooth, the password, LED settings, screen brightness, volume, games and power.

## How it behaves

- One console runs at a time. The console you pick in the picker becomes the one that starts when the kiosk boots.
- The kiosk runs offline. The one exception is the optional web remote, which is off until you start it (chapter 27).
- Each console keeps its own LED settings (chapter 14).
- Saves go to a temporary file first. The file is flushed to disk, and then it replaces the old file. The code is meant to survive a sudden power cut. This guide has no test results for that.
- A power governor plans the strip's brightness against the supply value you enter. It is an estimate, not a measurement. It protects the supply, not the LEDs (chapter 3).

## Check it worked

Answer these from this page:

1. How many consoles are there? (Seven.)
2. Does the kiosk run one console at a time, or several at once? (One at a time.)
3. Which chapter covers the power order? (Chapter 3.)
