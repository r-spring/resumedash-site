# Helm Desk 3: Brightness, Mains and Limiter

Five controls on the bridge scale, cap or cut the light: the **thrust** lever, the **mains** bat switch, the **white opacity** gauge, the **bloom** dial, and the **limiter** bat switch. Thrust sets the level you ask for. Mains turns the whole strip off and on without moving thrust. The limiter holds the output to 35 % of what thrust asks.

## Videos

| Part | Video | Length | Captions | Script |
|---|---|---|---|---|
| 3: Brightness, Mains and Limiter | [03-power-and-brightness.mp4](https://github.com/bottobot/ResumeDash/releases/download/led-console-v1.0/helm_desk-03-power-and-brightness.mp4) | 1:49 | [srt](../../videos/helm_desk/03-power-and-brightness.srt) | [md](../../videos/helm_desk/03-power-and-brightness.md) |

## Steps
1. Drag the thrust lever to the bottom. The strip goes dark. The glass conduits and the capsule stay lit.
2. Tap above the handle three times. Each tap brightens a notch: one twenty-third of the range.
3. Tap below the handle once. Each tap below dims a notch.
4. Drag thrust back to the top. Mains is an instant blackout that keeps every setting.
5. Tap the mains switch (`tog_u0`). The strip goes dark; the thrust lever has not moved.
6. Tap the mains switch again. The light comes back as it was.
7. Turn the white gauge down to zero. At zero the strip goes dark.
8. Turn the white gauge back up to full.
9. Tap the white gauge once. A tap adds 0.15 to the opacity; a tap past 0.92 drops it to 0.35, a third, so a tap never reaches dark.
10. Turn the white gauge back up to full.
11. Tap the bloom dial twice. Each tap turns it up a tenth; past the top it goes back to zero.
12. Tap the bloom dial once more. At a tenth, a faint glow.
13. Turn bloom back up. Opacity and bloom set a ceiling; thrust is the live dimmer.
14. Tap the limiter switch (`tog_u2`). The output drops to about a third of the light. In the videos, the amber label clears.
15. Tap the limiter switch again. Full light again.

Recap: thrust for live dimming, mains to black out, limiter for late nights.

## Reference
| Control | Where | Gesture | Range | Default |
|---|---|---|---|---|
| Thrust lever (`thrust`) | Upper left-centre | Drag vertically over 163.5 px of travel (down dims). A tap above the handle brightens by 1/23 of the range; a tap below dims by 1/23 | `0..255` | `255` |
| Mains (`tog_u0`) | Upper row, 1st switch | Tap, or a vertical flick of at least 10 px | On / Off | On (`True`) |
| Limiter (`tog_u2`) | Upper row, 3rd switch | Tap, or a vertical flick of at least 10 px | Full / 35 % | Full (`False`) |
| White gauge (`gauge_white`) | Left of centre stick | Drag round; a tap adds 0.15 (above 0.92 it wraps to 0.35) | `0..1` (`opacity`) | `1.0` |
| Bloom (`knob_b2`) | Bottom row, 3rd dial | Drag round; a tap adds 10 % (past 100 % it wraps to 0 %) | `0..1` (`bloom`) | `0.90` |

## Good to know
- Dragging thrust to the bottom sets brightness to 0 and leaves MAINS on. Dragging it back up lights the strip at once (`theme.py` `_set_pull`, `_move`).
- The master level is brightness, times 0.35 when the limiter is on, times opacity, times bloom. It is 0 while MAINS is off (`effect.py` `HelmEffect.compute`, lines 199 and 203-204).
- Bloom and opacity act exactly like thrust. Each multiplies the whole finished output, sparkles included (`effect.py` `compute`, lines 199 and 336).
- Thrust travel is 163.5 px, from the manifest's `travel_px`. The 180 px figure is only the fallback when a manifest has none (`starships/helm/layers/manifest.json`; `theme.py` `_init_motion`, `TRAVEL_PX`).
- Jellyfish breathing slows as brightness drops: the rate is 0.5 + brightness / 255 (`theme.py` `_live`).
