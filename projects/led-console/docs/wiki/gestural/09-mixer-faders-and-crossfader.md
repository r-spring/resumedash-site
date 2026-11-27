# Gestural 9: Channel faders, gain and the A/B crossfader

Video: [09-mixer-faders-and-crossfader.mp4](https://github.com/bottobot/ResumeDash/releases/download/led-console-v1.0/gestural-09-mixer-faders-and-crossfader.mp4) (1:55) · [captions](../../videos/gestural/09-mixer-faders-and-crossfader.srt) · [script](../../videos/gestural/09-mixer-faders-and-crossfader.md)

**3 MIXER** puts the four loops on DJ-style channel strips, `CH 1` to `CH 4`. Each strip wears its loop's colour and name: in Cosmic Nebula, CH 1 is violet and called Nebula Swell. Each strip has a GAIN knob, a level fader and a bus switch (A, THRU or B). A centre crossfader fades between bus A and bus B.

## Steps
1. Drag the `CH 1` fader to the bottom. Violet leaves the strip; cyan, magenta and gold play on. `MOTOR SNAP 0dB` glides all four faders to the 0 dB mark.
2. Tap `MOTOR SNAP 0dB`. Violet is back, and all four loops now play at the same level.
3. Drag `CH 1`'s `GAIN` up. GAIN lifts one channel above what its fader gives, up to twice as bright. At full GAIN the violet light is brighter; the others are unchanged.
4. Slide the crossfader fully to `A`. CH 1 and CH 2 feed bus A; CH 3 and CH 4 feed bus B. Bus A only: violet and cyan. Magenta and gold are gone.
5. Tap `THRU` on CH 3. THRU takes a channel past the crossfader, so it is always heard. Magenta is back, though the crossfader is still at A.
6. Tap `B` on CH 3. The curve buttons set how the two buses share the middle.
7. Slide the crossfader to the middle. `CONST PWR`: each bus at about 70 % in the middle, a smooth blend.
8. Tap `FAST CUT`. Both buses are at 100 % until the fader nears an end: sharp cuts.

Recap: faders and GAIN set levels; the crossfader picks bus A or B.

## Reference
| Control | Where | What it does | Range | Default |
|---|---|---|---|---|
| `CH 1` to `CH 4` strip title | Top of each strip | `CH n`, with the loop's name below it in the loop's colour | — | The show's loop names |
| `GAIN` | Top of each strip | Multiplies the channel's light: 0 is dark, 1 is unchanged, 2 is twice as bright. The dial shows -12.0 to +12.0 dB (`(value - 1) × 12`), with 0 dB at 1.0. Drag up or down. | 0 to 2 × | 1 (0 dB) |
| Channel fader | Each strip | The channel's level (`track.level`). The 0 dB mark is at 0.75. | 0 to 100 % | The track's own level: Cosmic Nebula 85, 80, 90 and 60 % |
| `M` and `S` | Each strip | Mute and solo the track: the same flags as the Looper's `MUTE` and `SOLO` (page 4) | On / off | Off |
| `MOTOR SNAP 0dB` | Top band, left of `BLACKOUT` | Glides all four faders to the 0 dB mark. GAIN and routing are not changed. | — | — |
| `A`, `THRU`, `B` | Row under each strip's blend buttons | Sends the channel to crossfader side A, past the crossfader (`THRU`), or to side B | A, THRU or B | A for CH 1 and CH 2; B for CH 3 and CH 4 |
| A/B crossfader | Centre, horizontal | Position 0 is all bus A, 1 is all bus B; the middle mixes both | 0 to 1 | Middle (0.5) |
| Curve row | Top of the crossfader panel | `CONST PWR` (cosine: about 71 % each at the centre), `LINEAR`, `FAST CUT` (100 % each until within 5 % of an end), `EXP` (25 % each at the centre) | 4 curves | `CONST PWR` |

## Good to know
- Faders, GAIN, bus routing and the crossfader reach the strip only while this tab is open (`main.py` `_strip_frame`).
- GAIN, bus routing and the crossfader are not stored in scenes. PRESET, LOAD and SAVE & APPLY in SETUP leave them as they are (`engine/scene_store.py` `extract_scene_from_tracks`; `main.py` `apply_settings`).
- The fader and the Cockpit's TRK faders move together: each reads and writes the same track level (`ui/performance_mixer.py` `_on_fader_change`; `ui/cockpit_looper.py` `_on_fader_change`).
- CONST PWR uses cosine and sine gains, so the two buses sum to a steady level through the middle (`engine/compositor.py` `calculate_crossfader_gains`).
