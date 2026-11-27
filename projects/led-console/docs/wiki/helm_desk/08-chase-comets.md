# Helm Desk 8: Key Switch and Comet Chase

The brass key switch turns the soft bands into comets: bright heads with tails that fade toward the back, chasing along the strip. Two dials at the upper right set how many comets there are and how long their tails run.

## Videos

| Part | Video | Length | Captions | Script |
|---|---|---|---|---|
| 8: Key Switch and Comet Chase | [08-chase-comets.mp4](https://github.com/bottobot/ResumeDash/releases/download/led-console-v1.0/helm_desk-08-chase-comets.mp4) | 1:31 | [srt](../../videos/helm_desk/08-chase-comets.srt) | [md](../../videos/helm_desk/08-chase-comets.md) |

## Steps
1. Tap the brass key (`key`, at 1515, 522). The key turns: two comets race forward, tails behind.
2. Flick the right stick up. Still two: chase ignores band count, width and softness.
3. Turn heads (`knob_ru1`) fully down. One comet sweeps the strip.
4. Turn heads fully up. Four comets, evenly spaced.
5. Turn tail (`knob_ru0`) fully down. Short tails: tight darts.
6. Turn tail fully up. Long tails fill the gaps behind every head.
7. Turn tail back to the middle. The rubber gland reverses travel.
8. Tap the cable gland (`gland`). Reversed: the comets run backward, tail first.
9. Tap the gland again.
10. Tap the mirror switch (`tog_u4`). Mirror on: comets run in from both ends to the middle.
11. Tap the mirror switch again.
12. Tap the spectrum switch (`tog_u3`). Spectrum wins: a rainbow, no comets, though the key is still on.
13. Tap the spectrum switch again.
14. Tap the key again. Key back: the bands return.

Recap: chase for energy; fewer heads and long tails feel calmer.

## Reference
| Control | Where | Gesture | Range | Default |
|---|---|---|---|---|
| Brass key switch (`key`) | Mid-lower right (1515, 522) | Tap turns the key 90 degrees (0.18 s) | Bands / Comet chase | Bands (`False`) |
| Heads (`knob_ru1`) | Upper far right, lower dial | Drag round; tap +10 % | 1 + floor(heads x 3 + 0.5): 1 to 4 comets | `0.25` (2 comets) |
| Tail (`knob_ru0`) | Upper far right, top dial | Drag round; tap +10 % | 0.05 + 0.45 x tail: 5 % to 50 % of the strip's length (of each half, with MIRROR on) | `0.40` (23 %) |
| Cable gland (`gland`) | Lower centre | Tap toggles reverse | Forward / Reverse | Forward (`False`) |

## Good to know
- Chase ignores BANDS, WIDTH and SOFTNESS. Their values are kept and return when the key turns off (`effect.py` `compute`, lines 240-252).
- Chase does nothing while SPECTRUM is on. FLOOR still applies between the comets (`effect.py` `compute`, lines 233-240, 279-292).
- In chase, the colour is a fixed blend from START to END along the strip, and the comets reveal it (`effect.py` `compute`, `copyto(G, U)`).
- Each tail fades with the square of its distance from the head (`effect.py` `compute`, line 250). Reversed comets travel toward LED 0 tail first: the bright head stays on the far-end side of each comet (`effect.py` `compute`, lines 205, 208, 244-251).
- With MIRROR on, the comets run in from both ends to the middle, and each half holds the comet pattern (`effect.py` `compute`, lines 225-229).
- In PILOT, holding the thumb button turns chase on and letting go turns it off again. If chase was already on, the thumb does nothing (`joy_profiles.py` `Pilot.thumb`).
