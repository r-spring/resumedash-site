# Gestural 5: Tempo, TAP and QUANTIZE

Video: [05-tempo-and-quantize.mp4](https://github.com/bottobot/ResumeDash/releases/download/led-console-v1.0/gestural-05-tempo-and-quantize.mp4) (1:50) · [captions](../../videos/gestural/05-tempo-and-quantize.srt) · [script](../../videos/gestural/05-tempo-and-quantize.md)

The tempo sets how fast every loop laps the strip. **QUANTIZE** holds playback on a beat grid, so the light jumps from step to step instead of gliding. It changes only how a loop plays: the stroke you drew is kept as drawn, and the ribbon still shows it as drawn. In this example Track 1 is one sweep across the strip, and at 120 BPM its 2-bar loop takes 4 seconds a lap.

## Steps
1. Tap `+` three times. `+` and `-` change the tempo by 1 BPM a tap: now 123. `TAP` takes the tempo from your taps, so tap along with the music.
2. Tap `TAP` four times, a third of a second apart. Taps a third of a second apart give 180 BPM. Every loop laps faster: this 2-bar loop now takes 2.7 seconds.
3. Tap `TAP` as fast as you can. `TAP` stops at 240 BPM, its fastest. A pause of more than 2.2 seconds makes `TAP` start counting afresh.
4. Tap `TAP` four times, slowly. Taps two-thirds of a second apart give 90 BPM: 5.3 seconds a lap.
5. Tap `QUANTIZE` three times. QUANTIZE makes the light hold still, then jump, on the beat. It starts on 1/16: 16 short holds per bar, too short to notice. After 1/8 and 1/4 comes 1 BAR: one hold per bar, two per lap here. The light holds here, then jumps here for the next bar.
6. Tap `QUANTIZE` once. FREE: no grid, the light glides the whole way again. One grid is held by all four tracks; Cockpit's `QUANT` button sets the same grid (page 11).

Recap: TAP or `-` `+` for tempo; QUANTIZE to move on the beat.

## Reference
| Control | Where | What it does | Range | Default |
|---|---|---|---|---|
| `-` and `+` | 1 LOOPER, top band | Tempo, 1 BPM a tap (`adjust_bpm`) | 30 to 300 BPM | 120 BPM |
| `TAP` | 1 LOOPER, top band | Tempo from the last 8 taps. A pause of more than 2.2 s starts the count again (`handle_tap_tempo`). | 40 to 240 BPM | — |
| `TAP BPM` | 4 COCKPIT, under the knobs | Tempo from the time between the last two taps, when they are 0.2 to 2.0 s apart (`_on_tap_tempo`). | 40 to 240 BPM | — |
| `MASTER BPM` | 4 COCKPIT, knob | Tempo (`knob_bpm`) | 60 to 180 BPM | The show's tempo: 120 BPM in Cosmic Nebula |
| `QUANTIZE` | 1 LOOPER, top band | The grid for all four tracks. Cycles FREE, 1/16, 1/8, 1/4, 1 BAR, then FREE again, and shows the grid. | 5 settings | 1/16 at start |
| `QUANT` | 4 COCKPIT, under the knobs | The same grid and the same cycle. The button reads, for example, `QUANT 1/16`. | 5 settings | 1/16 at start |

## Good to know
- Playback holds at the start of each step. The stored stroke is never snapped (`engine/track.py` `LoopTrack.snapped_t`, called from `render`).
- On 1 BAR a 2-bar loop holds in two places per lap, one bar each. A 1-bar loop holds in one place for ever (`snapped_t`).
- TAP and the `-` `+` buttons have different ranges: TAP gives 40 to 240 BPM, the buttons 30 to 300 (`ui/looper_deck.py` `handle_tap_tempo`, `adjust_bpm`). The Cockpit's TAP BPM uses only the last interval (`ui/cockpit_looper.py` `_on_tap_tempo`).
- One grid is held by all four tracks. The Looper's `QUANTIZE` and the Cockpit's `QUANT` both set it on every track and both show it (`ui/looper_deck.py` `set_quantize_mode`, `cycle_quantize_mode`; `ui/cockpit_looper.py` `_on_cycle_quantize`).
- The grid is not saved with the session. Every start sets all four tracks to 1/16 (`main.py` `_init_interfaces`, `DEFAULT_QUANTIZE`).
