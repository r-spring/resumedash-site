# Gestural 11: Live performance in the Cockpit

**4 COCKPIT** puts live recording, six performance knobs, the track faders, the transport and the console-wide MASTER fader on one screen. `TRK 1` to `TRK 4` choose the track for RECORD, OVERDUB, the ribbon, CLEAR, MUTE TRACK, SOLO TRACK, TRACK LEVEL and LOOP LENGTH. At start Track 1 is chosen. The Cockpit is covered in three parts.

## Videos

| Part | Video | Length | Captions | Script |
|---|---|---|---|---|
| 11a | [11a-cockpit-master-record-freeze.mp4](https://github.com/bottobot/ResumeDash/releases/download/led-console-v1.0/gestural-11a-cockpit-master-record-freeze.mp4) | 1:41 | [srt](../../videos/gestural/11a-cockpit-master-record-freeze.srt) | [md](../../videos/gestural/11a-cockpit-master-record-freeze.md) |
| 11b | [11b-cockpit-tracks-and-knobs.mp4](https://github.com/bottobot/ResumeDash/releases/download/led-console-v1.0/gestural-11b-cockpit-tracks-and-knobs.mp4) | 1:57 | [srt](../../videos/gestural/11b-cockpit-tracks-and-knobs.srt) | [md](../../videos/gestural/11b-cockpit-tracks-and-knobs.md) |
| 11c | [11c-cockpit-transport-and-tempo.mp4](https://github.com/bottobot/ResumeDash/releases/download/led-console-v1.0/gestural-11c-cockpit-transport-and-tempo.mp4) | 1:55 | [srt](../../videos/gestural/11c-cockpit-transport-and-tempo.srt) | [md](../../videos/gestural/11c-cockpit-transport-and-tempo.md) |

## Steps

### 11a: Cockpit MASTER, RECORD and FREEZE
1. Drag `MASTER` down to 30 %. Every colour dims, and the top band reads `MASTER 30%`.
2. Tap `1 LOOPER`. The strip stays at 30 % on the Looper too. The Looper's preview shows the mix before MASTER; its amps, what the strip draws.
3. Tap `4 COCKPIT`.
4. Drag `MASTER` back up to 90 %.
5. Tap `RECORD`. RECORD replaces the chosen track's loop with your next stroke.
6. Draw across the big ribbon. Lifting ends the take: Track 1 now plays your stroke, not its old loop.
7. Tap `OVERDUB`. OVERDUB adds strokes to the loop until you tap it again.
8. Draw a short stroke on the right.
9. Tap `OVERDUB` again. Track 1 now plays both strokes in one loop.
10. Tap `FREEZE`. FREEZE stops the Cockpit clock: the light holds still. Frozen: the strip and the clock stand still.
11. Tap `FREEZE` again. It plays on from the same point.

Recap: MASTER dims every tab; RECORD replaces, OVERDUB adds; FREEZE holds.

### 11b: Cockpit tracks, faders and knobs
1. Tap `TRK 2`. The display names it: Track 2, Astral Cyan Stream.
2. Drag the `TRK 3` fader to the bottom. Magenta leaves the strip; its lane keeps the drawing. Each fader sets one track's level, whichever track is chosen.
3. Turn `TRACK LEVEL` down. Track 2's cyan fades, and its fader follows the knob. TRACK LEVEL is the chosen track's level.
4. Turn `LOOP LENGTH` all the way up. 16 bars: Track 2 now takes 32 seconds a lap. LOOP LENGTH sets the chosen track's length: 1, 2, 4, 8 or 16 bars.
5. Turn `DECAY TAIL` all the way up. Every light now leaves a long, slow-fading wake. DECAY TAIL acts on all four tracks at once.
6. Turn `INPUT GAIN` up. INPUT GAIN sets how wide your next strokes draw.
7. Tap `TRK 4`.
8. Tap `RECORD`.
9. Draw low across the ribbon. Drawn low, yet wide: INPUT GAIN made the gold light over twice as wide.
10. Turn `MASTER BPM` all the way up. MASTER BPM sets the tempo, 60 to 180 BPM: 180 BPM, and every loop laps faster.

Recap: TRK chooses; faders and TRACK LEVEL set levels; the knobs shape every loop.

### 11c: Cockpit transport, TAP, REVERSE and QUANT
1. Tap `MUTE TRACK`. Track 1 is muted: violet leaves the strip.
2. Tap `MUTE TRACK` again.
3. Tap `SOLO TRACK`. Soloed: Track 1 alone lights the strip.
4. Tap `SOLO TRACK` again.
5. Tap `PLAY`. PLAY goes dark: the clock and the lights stand still.
6. Tap `PLAY` again.
7. Tap `STOP`. STOP stops and rewinds the clock to the start.
8. Tap `PLAY`.
9. Tap `CLEAR`. CLEAR empties only the chosen track: Track 1. The others play on.
10. Tap `TAP BPM` twice, 0.4 seconds apart. 150 BPM: every loop laps faster.
11. Tap `REVERSE`. Every loop runs backwards, each at its own speed.
12. Tap `REVERSE` again.
13. Tap `QUANT` three times. QUANT 1 BAR: each loop holds still for a bar, then jumps. The Looper's QUANTIZE button shows and sets the same grid.
14. Tap `QUANT` twice. FREE, then back to 1/16. The display's `GOV` is the power limit: under 100 %, the strip is dimmed.

Recap: MUTE and SOLO TRACK, PLAY, STOP and CLEAR; TAP BPM, REVERSE and QUANT are the tempo tools.

## Reference
| Control | Where | What it does | Range | Default |
|---|---|---|---|---|
| `INPUT GAIN` | Left bank, knob | Sets the width of the next strokes: `(0.04 + 0.12 × height) × input gain`, clamped to 0.02 to 0.25 (`record_ribbon_sample`). | 0.2 to 2.5 | 1.0 |
| `TRACK LEVEL` | Left bank, knob | The chosen track's level; its TRK fader follows (`_on_active_track_level_change`). | 0 to 100 % | The track's own level |
| `LOOP LENGTH` | Left bank, knob | The chosen track's loop length, snapped to 1, 2, 4, 8 or 16 bars (`_on_loop_bars_change`). | 1, 2, 4, 8 or 16 bars | The track's own bars |
| `DECAY TAIL` | Left bank, knob | The wake length, set on all four tracks (`_set_track_macro`). | 0.40 to 0.98 | 0.85 at start; turning the knob sets every track |
| `SMOOTHING` | Left bank, knob | Smoothing of the next strokes, set on all four tracks. | 0.10 to 0.95 | 0.65 at start; turning the knob sets every track |
| `MASTER BPM` | Left bank, knob | The tempo (`knob_bpm`). | 60 to 180 BPM | The show's tempo |
| `TAP BPM` | Left bank, under the knobs | Tempo from the gap between the last two taps, when they are 0.2 to 2.0 s apart (`_on_tap_tempo`). | 40 to 240 BPM | — |
| `REVERSE` | Left bank, under the knobs | Runs every track backwards, or forwards again. Each track keeps its speed (`_on_toggle_reverse`). | On / off | Off |
| `QUANT` | Left bank, under the knobs | The grid for all four tracks. The button reads `QUANT 1/16`, `QUANT 1/8`, `QUANT 1/4`, `QUANT 1 BAR` or `QUANT FREE` (`_on_cycle_quantize`). | FREE, 1/16, 1/8, 1/4, 1 BAR | 1/16 |
| `TRK 1` to `TRK 4` | Right bank, buttons | Choose the track for the controls above and for RECORD, OVERDUB, the ribbon, CLEAR, MUTE TRACK and SOLO TRACK (`_select_track`). | — | `TRK 1` |
| `TRK 1` to `TRK 4` fader | Right bank | That track's level, whichever track is chosen (`_on_fader_change`). | 0 to 100 % | The track's own level |
| `MUTE TRACK`, `SOLO TRACK` | Right bank | Mutes or solos the chosen track (`_toggle_mute_active_track`, `_toggle_solo_active_track`). | On / off | Off |
| `MASTER` fader | Right bank, far right | Brightness of the whole strip, on every tab (`master_brightness`). | 0 to 100 % | 90 % at start; each show sets its own |
| Ribbon | Centre | Live capture: X is the strip position, Y is the width. Lifting ends a RECORD take. | — | — |
| `RECORD` | Transport, first | Starts a take that replaces the chosen track's loop when you lift (`_on_rec_click`, `handle_event`). | On / off | Off |
| `PLAY` | Transport, second | Starts and stops the clock. Stopping also drops RECORD and OVERDUB (`_on_play_click`). | On / off | On |
| `OVERDUB` | Transport, third | Adds strokes to the chosen track until tapped again (`_on_dub_click`). | On / off | Off |
| `STOP` | Transport, fourth | Stops the clock, rewinds it to 0, and finishes any take (`_on_stop_click`). | — | — |
| `CLEAR` | Transport, fifth | Empties the chosen track only (`_on_clear_click`). | — | — |
| `FREEZE` | Transport, sixth | Holds the clock and the strip. Tapping it again plays on from the same point (`update`). | On / off | Off |
| HUD | Top of the screen | `TRK n: NAME [STATE]`, `CURRENT: amps / supply`, where amps is the current the strip is sent: after MASTER and the power limit, and 0.00 A while the output is off or before SETUP is saved. The top line's `POWER:` shows the same number. `GOV: NN%` is the power governor's scale (`_render_hud`). | — | — |

## Good to know
- MASTER dims every tab. The Cockpit applies it to its own frame (`ui/cockpit_looper.py` `update`), and the other tabs get it from `_apply_master` in `main.py`.
- The Looper's preview shows the mix before MASTER. Its amps readout shows what the strip draws, after MASTER and the power limit, and 0.0 A while the strip is dark (`main.py` `update`, `ui/looper_deck.py` `render`).
- `LEDS ON` appears only after the phone remote's `power.off` (`main.py` `set_output`).
- `REVERSE` keeps each track's speed: a 2x track runs at -2x, and at 2x again when reversed back (`_on_toggle_reverse`).
- `RECORD` ends when you lift; `OVERDUB` stays open until you tap it again (`handle_event` on `MOUSEBUTTONUP`, `_on_dub_click`).
- `FREEZE` stops the Cockpit clock as well as the picture (`ui/cockpit_looper.py` `update`).
- The Cockpit's `TAP BPM` uses only the last interval. The Looper's `TAP` averages up to 8 taps (page 5).
- `QUANT` and the Looper's `QUANTIZE` share one grid (page 5).
