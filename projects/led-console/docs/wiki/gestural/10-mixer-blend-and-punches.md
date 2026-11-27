# Gestural 10: Blend modes, punch pads and BLACKOUT

Video: [10-mixer-blend-and-punches.mp4](https://github.com/bottobot/ResumeDash/releases/download/led-console-v1.0/gestural-10-mixer-blend-and-punches.mp4) (1:44) · [captions](../../videos/gestural/10-mixer-blend-and-punches.srt) · [script](../../videos/gestural/10-mixer-blend-and-punches.md)

**3 MIXER** also sets how each channel mixes into the channels before it, with the blend buttons `ADD`, `SCR`, `MPY` and `CDG`. It has four momentary punch pads, and a `BLACKOUT` latch. In this example CH 1 is a still warm wash and CH 2 a cyan light, with CH 3 and CH 4 muted. On ADD the cyan adds onto the wash, so it is brighter where they cross.

## Steps
1. Tap `MPY` on CH 2. MPY multiplies: the wash shows only where the cyan light is. Use it as a moving window onto another loop.
2. Tap `ADD` on CH 2. Back on ADD: the whole wash returns.
3. Press and hold `STROBE PUNCH`. Full white, flashing about 14 times a second. Let go and the mix is back at once.
4. Press and hold `FREEZE LOOP`. It stops trails fading: the light keeps moving and paints streaks along its path. Let go and the streaks fade.
5. Press and hold `GLITCH STUTTER`. The lights jump in quarter-beat steps while held. A quick double tap latches a pad on, hands free.
6. Double-tap `REVERSE ALL`. Latched: the pad stays lit, and every loop runs backwards.
7. Double-tap `REVERSE ALL` again. Unlatched: forward again.
8. Tap `BLACKOUT`. It cuts the Mixer's output to black, while this tab is open. Black strip, 0.0 A.
9. Tap `BLACKOUT` again. The mix is back.

Recap: MPY masks, pads act while held or latched, and BLACKOUT cuts.

## Reference
| Control | Where | What it does | Range | Default |
|---|---|---|---|---|
| `ADD`, `SCR`, `MPY`, `CDG` | Each strip, above its bus row | How the channel mixes into the channels before it on its bus. `ADD` adds the light, clipping toward white only where the sum passes full. `SCR` screens. `MPY` multiplies, so the layers below show only where this channel is lit. `CDG` is colour dodge. | One of four | `ADD` |
| `STROBE PUNCH` (subtitle `14Hz HYPER FLASH`) | Centre section, first pad | While held, full white on alternate 1/28 s slots: about 14 flashes a second | Hold, or double-tap to latch | Off |
| `GLITCH STUTTER` (subtitle `1/16 BEAT REPEAT`) | Centre section, second pad | While held, the clock holds to quarter-beat steps: 0.125 s at 120 BPM | Hold, or double-tap to latch | Off |
| `REVERSE ALL` (subtitle `INVERT DIR`) | Centre section, third pad | While held or latched, every track's speed is negated | Hold, or double-tap to latch | Off |
| `FREEZE LOOP` (subtitle `INFINITE ECHO`) | Centre section, fourth pad | While held, the trail decay is set to 0.999, so streaks build up and fade after release. Motion continues. | Hold, or double-tap to latch | Off |
| Double tap | Any pad | A press within 0.32 s of the last press toggles the latch. The first double tap latches, the next unlatches. A single tap does not latch. | 0.32 s | — |
| `BLACKOUT` | Top band, Mixer tab | A latch. The Mixer's output is zeroed; the clock keeps running. Other tabs keep showing their own mix. | On / off | Off |

## Good to know
- Channels mix in order, CH 1 first, within their bus. The THRU bus is added after the crossfader, so it is not faded (`ui/performance_mixer.py` `update`, `blend_buffers`).
- A pad acts while it is held. A double press latches it (`ui/performance_mixer.py` `PunchInFXPad.handle_event`).
- The pads and BLACKOUT reach the strip only while the Mixer tab is open (`main.py` `_strip_frame`).
- The strobe is set by time, not by frame count: its white flash alternates every 1/28 s, so it runs at about 14 Hz at any frame rate (`ui/performance_mixer.py` `update`).
