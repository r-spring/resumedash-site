# Engine Bay 1: A tour of the panel

Video: [01-tour.mp4](https://github.com/bottobot/ResumeDash/releases/download/led-console-v1.0/engine_bay-01-tour.mp4) (1:31) · [captions](../../videos/engine_bay/01-tour.srt) · [script](../../videos/engine_bay/01-tour.md)

Engine Bay is a photograph of an engine panel whose levers, switches, sockets, dials and knobs drive your LED strip. This tour says what each part of the screen is for, so the later videos can be followed. The lever sets brightness, the wheel sets colour, and the rest shapes the light.

## Steps
1. In the video, the LED STRIP band under the screen shows the real strip. An amber POWER LIMIT label on that band means the console is dimming the strip to protect the power supply (it does at the first-start settings: 565 LEDs on a 5.6 A supply).
2. The two glass tubes in the photo glow with the light the console makes. COMPUTED STRIP (bottom right) shows the same, small.
3. Where things are on the photo: the THRUST lever (left) sets brightness; the wheel (top, right of centre) sets colour; the stick (centre right) moves the light; four switches (top right) are MAINS, MOTION, LIMITER and SPECTRUM; two rows of sockets pick the two colours; two dials (one dims, one makes the colours wander) and four knobs (they shape the bright patch and its glints) sit on the photo; sixteen zone switches (bottom left) each light one sixteenth of the strip; the round REVERSE button sits between them.
4. Drag the THRUST lever down: the whole strip dims. The left column names the control you touched and its value. Drag it back up.
5. Every switch, socket and zone also has a button on the right-hand rail. Tap zone 1: the first sixteenth of the strip goes dark. Tap it again.
6. Tap PATCH for a closer look at the colour sockets. Tap ZONES for a closer look at the zone switches. Tap PANEL to show the whole photo again.
7. SETUP holds the strip length, power supply and colour order (video 2). CONSOLES goes back to the list of consoles.

## Reference
| Part of the screen | Where | What it is for |
|---|---|---|
| Left column | Left | ENGINE BAY title; the name, value and hint of the last control touched; output mode (SIMULATION on a PC, SPI OUTPUT on the Pi, OUTPUT UNAVAILABLE when there is no SPI device, LED SETUP NEEDED before the first save); LED count; Master level; a hint line |
| PANEL / PATCH / ZONES | Left column, bottom | How much of the photo is shown |
| SETUP | Left column, bottom right | LED SETUP (video 2) |
| The photo | Centre | Every control (see the [inventory](README.md#controls-on-the-photo-42-touch-targets-themepy-_control_table-hit-areas-in-starshipsengine-baylayersmanifestjson)) |
| CONSOLES | Top right | Back to the console picker |
| Rail | Right | POWER AND MOTION (four switches), NEAR PIGMENT, FAR PIGMENT (six swatches each), STRIP ZONES (1-16), Direction (REVERSE) |
| COMPUTED STRIP | Bottom right | 48 samples of the light Engine Bay computes |

## Good to know
- The tubes and COMPUTED STRIP show the light before the power limit and the colour order are applied, so they can look brighter or differently coloured than the real strip (`theme.py` `render`, `_dashboard` read `host._frame`; the governor runs later in the LED worker).
- Saving: `state.json` is written when the glass has been quiet for 0.5 s, or at most 5 s after a change (`host.py` `maybe_persist`, `main.py` `run`). The view (PANEL / PATCH / ZONES) is not saved.
- Four quick taps in the top-left corner open the system menu and leave Engine Bay (`main.py` `handle_event`, `multi/corner_code.py`).
