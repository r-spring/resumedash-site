# Gestural 4: Hiding and isolating loops with MUTE and SOLO

Video: [04-mute-and-solo.mp4](https://github.com/bottobot/ResumeDash/releases/download/led-console-v1.0/gestural-04-mute-and-solo.mp4) (1:07) · [captions](../../videos/gestural/04-mute-and-solo.srt) · [script](../../videos/gestural/04-mute-and-solo.md)

**MUTE** takes a loop off the strip, and **SOLO** plays only the soloed loops. Neither erases the loop: it keeps running, in time with the others. In this example Track 1 sweeps violet on the left and Track 2 sweeps cyan on the right.

## Steps
1. Tap `MUTE` on Track 2. Cyan leaves the strip. Track 2 reads `MUTED`; its curve stays, greyed.
2. Tap `MUTE` on Track 2 again. Track 2 is back, still in time with Track 1.
3. Tap `SOLO` on Track 1. Only Track 1 lights the strip, though Track 2 is not muted.
4. Tap `SOLO` on Track 2 too. Two solos: both soloed tracks play.
5. Tap `SOLO` on Track 1 again. Only Track 2 is soloed now: Track 1 drops out.
6. Tap `SOLO` on Track 2 again. No solo is left: every unmuted track plays.

Recap: MUTE drops a loop out; SOLO plays only the soloed ones.

## Reference
| Button | Where | What it does | Range | Default |
|---|---|---|---|---|
| `MUTE` | Row buttons, bottom left | Silences the row on the strip. The loop keeps running, and the row reads `MUTED` (`track.muted`). | On / off | Off |
| `SOLO` | Row buttons, bottom middle | While any row is soloed, only soloed rows reach the strip. The row reads `SOLO` (`track.soloed`). | On / off | Off |
| `M` and `S` | Mixer channel strip | The same two flags as the Looper's `MUTE` and `SOLO` (page 9). | On / off | Off |
| `MUTE TRACK` and `SOLO TRACK` | Cockpit, right bank | The same two flags, for the chosen track (page 11). | On / off | Off |

## Good to know
- Mute and solo are flags on the shared track objects (`engine/track.py` `LoopTrack.muted`, `soloed`), so the Mixer and the Cockpit show the same state (`ui/performance_mixer.py`, `ui/cockpit_looper.py`).
- Several rows can be soloed at once. The rule is in `engine/track.py` `render`: a track is silent while any track is soloed and it is not.
- A muted row's curve turns grey but stays on its ribbon (`ui/looper_deck.py` `WaveformRibbon.curve_color`).
- Mute and solo are saved with the session and in presets (`engine/scene_store.py` `extract_scene_from_tracks`, `parse_scene`).
