# Gestural 1: Four views of one set of loops

Video: [01-four-views.mp4](https://github.com/bottobot/ResumeDash/releases/download/led-console-v1.0/gestural-01-four-views.mp4) (1:11) · [captions](../../videos/gestural/01-four-views.srt) · [script](../../videos/gestural/01-four-views.md)

Gestural plays four light loops, one per track, and four tabs show them in different ways: **1 LOOPER**, **2 SCULPTOR**, **3 MIXER** and **4 COCKPIT**. Each loop has its own colour, shown on its row and on the strip. On `1 LOOPER` each loop is one row, with a white playhead crossing its ribbon. Switching tabs changes what you are working on without stopping the clock.

## Steps
1. Tap `2 SCULPTOR`. Sculptor edits Track 1 as a curve. The strip still plays all four loops.
2. Tap `3 MIXER`. Mixer shows a channel per loop, a crossfader and effect pads. Its faders and effects reach the strip only while this tab is open.
3. Tap `4 COCKPIT`. Cockpit has one big ribbon, knobs and faders on one screen. Its MASTER fader dims the strip on every tab (page 11).
4. Tap `1 LOOPER`. MASTER, SAVE, LOAD, PRESET, SETUP and CONSOLES are on every tab. The phone remote can switch the LEDs off, and then `LEDS ON` appears.
5. Tap `LEDS ON`. The strip lights again.

Recap: four tabs, one set of loops, one strip.

## Reference
| Control | Where | What it does | Range | Default |
|---|---|---|---|---|
| `1 LOOPER` | Top band, left | One row per loop, each with its ribbon, buttons and status. Record, overdub, mute, solo and bar length for all four tracks. | — | — |
| `2 SCULPTOR` | Top band, left | Reshapes Track 1's curve, and sets its speed, reverse, phase and trail. | — | — |
| `3 MIXER` | Top band, left | Channel faders, GAIN, blend modes, A/THRU/B routing, the crossfader, punch pads and BLACKOUT. | — | — |
| `4 COCKPIT` | Top band, left | One-screen performance: the ribbon, six knobs, transport, track faders and the MASTER fader. | — | — |
| `LEDS ON` | Top band, left of `SAVE` | Turns the strip output back on. Shown only while the output is off. | — | Hidden (output on) |
| `MASTER NN%` | Top band, left of `SAVE` | Console brightness, from the Cockpit's MASTER fader. | 0 to 100 % | 90 % in Cosmic Nebula; each show sets its own |
| `SAVE`, `LOAD`, `PRESET`, `SETUP`, `CONSOLES` | Top band, right | Save and load the session, switch between the four shows, open the hardware settings, and return to the console picker. | — | — |

## Good to know
- The strip shows the four-track Looper mix on `1 LOOPER` and `2 SCULPTOR`. On `3 MIXER` and `4 COCKPIT` it shows that tab's own mix while the tab is open (`main.py` `_strip_frame`).
- MASTER applies on every tab. The Looper and Mixer frames are scaled in `main.py` `_apply_master`; the Cockpit applies it to its own frame (`ui/cockpit_looper.py` `update`).
- The Looper clock keeps running while another tab is open, so a loop does not freeze when you leave `1 LOOPER` (`main.py` `_strip_frame`).
- At start-up the output is on, so `LEDS ON` is hidden. It appears only after the phone remote's `power.off`, with the toast `LEDS OFF BY REMOTE` (`main.py` `set_output`).
