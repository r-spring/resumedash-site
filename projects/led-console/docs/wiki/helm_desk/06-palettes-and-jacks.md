# Helm Desk 6: Palettes, Jacks, Saturation and Wash

Three glass domes and fourteen upper brass patch jacks pick the two colours the strip blends between: the start colour and the end colour. The saturation dial and the wash switch then soften or warm the palette.

## Videos

| Part | Video | Length | Captions | Script |
|---|---|---|---|---|
| 6: Palettes, Jacks, Saturation and Wash | [06-palettes-and-jacks.mp4](https://github.com/bottobot/ResumeDash/releases/download/led-console-v1.0/helm_desk-06-palettes-and-jacks.mp4) | 1:49 | [srt](../../videos/helm_desk/06-palettes-and-jacks.srt) | [md](../../videos/helm_desk/06-palettes-and-jacks.md) |

## Steps
1. Tap the blue dome (`btn_blue`). The strip blends from blue to teal, and the jacks of those two colours light up.
2. Tap the teal dome (`btn_teal`). Teal to gold.
3. Tap the violet dome (`btn_violet`). Violet to rose.
4. Tap the orange jack in the top row (`jack_u4`). The start colour turns orange; only that jack in the row stays lit.
5. Tap the teal jack in the bottom row (`jack_v2`). The end colour turns teal: orange now blends into teal.
6. Turn saturation (`knob_b0`) down. The colours fade toward grey.
7. Turn saturation fully up. Full colour returns.
8. Tap the blue dome again.
9. Tap the wash switch (`tog_side`). Wash on: the cool blues turn warmer and paler.
10. Tap the wash switch again. Wash off: the pure colours return.
11. Tap the spectrum switch (`tog_u3`).
12. Tap the teal dome. In the rainbow, domes and jacks change nothing on the strip.
13. Turn saturation down. In the rainbow, low saturation fades toward white, not grey.
14. Turn saturation back up, then tap the spectrum switch again.

Recap: domes for quick pairs, jacks for your own, wash for a cosy room.

## Reference
| Control | Where | Gesture | Options / Range | Default |
|---|---|---|---|---|
| Dome presets (`btn_blue`, `btn_teal`, `btn_violet`) | Lower far right | Tap; the pair is set when the finger lifts | Blue-Teal (`#3aa0ff`, `#3dffe0`); Teal-Gold (`#3dffe0`, `#ffe14a`); Violet-Rose (`#c45cff`, `#ff5ea8`) | — |
| Start jacks (`jack_u0..6`) | Upper patch board, top row | Tap | Violet, Blue, Teal, Gold, Orange, Rose, Warm White | Violet (`#c45cff`) |
| End jacks (`jack_v0..6`) | Upper patch board, bottom row | Tap | The same 7 colours | Warm White (`#fff6ee`) |
| Saturation (`knob_b0`) | Bottom row, 1st dial | Drag round; tap +10 % | `0..1` | `0.92` |
| Wash (`tog_side`) | Right of upper patch board | Tap, or a vertical flick | Off / On (each lit colour is blended with `#ffd9a8`) | Off (`False`) |

The colour names in this table are descriptive. The code stores only the hex values.

## Good to know
- Each jack lights for the colour it selects, and only one jack per row is lit at a time (`theme.py` `_reconcile`).
- The helm wheel's hue starts at +18 degrees. That turns every colour round the hue circle; it is not a warm shift. Gold becomes yellow-green and blue becomes more violet. Set the hue to 0 to match the strip to the jacks exactly (`effect.py` `PARAMS`, `hue`; `theme.py` `_set_wheel`).
- The blend repeats once per band and slides with the bands' travel, in the opposite direction, with a hard seam where the end colour jumps back to the start. With one band, travel paused and shift 0, the blend runs once from the first LED to the last (`effect.py` `compute`, lines 264-270).
- Low saturation pulls each colour toward the grey of its own channel average. Only with SPECTRUM on does it fade toward white (`effect.py` `compute`, lines 238 and 271-278).
- Wash: each lit colour becomes 60 % of itself plus 40 % of its brightest channel times `#ffd9a8`. It is applied after the wheel and spread (`effect.py` `compute`, lines 303-311).
- With SPECTRUM on, the domes and jacks still set start and end and light their rings, but the strip keeps the rainbow until SPECTRUM is off (`theme.py` `_press_button`; `effect.py` `compute`, lines 233-238).
