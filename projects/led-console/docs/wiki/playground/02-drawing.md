# Light Playground 2: Drawing with colour

| Part | Video | Length |
|---|---|---|
| 2 | [02-drawing.mp4](https://github.com/bottobot/ResumeDash/releases/download/led-console-v1.0/playground-02-drawing.mp4) · [captions](../../videos/playground/02-drawing.srt) · [script](../../videos/playground/02-drawing.md) | 1:17 |

Drawing is the whole point of the child page: pick a colour, touch the light tube in the drawing well, and the LEDs under the finger light up in that colour on the real strip and stay lit.

## Steps
1. Tap Orange. The white frame moves to it, and a dark navy tick sits on its dot.
2. Draw along the line from its left end. The start of the strip turns orange. Left on the screen is the start of the strip.
3. Tap once on the line. One touch lights a short stretch, soft at the edges.
4. Draw just beside the line. Beside the line the light is faint. Draw on it.
5. Tap Green.
6. Draw over part of the orange. Green replaces orange where you draw. Where the two meet, they blend.
7. Tap Pink.
8. Draw down off the panel, and back. Over the buttons nothing is pressed: Pink is still picked. Back on the line, it draws again.

Painted light stays. It never fades. Two fingers can paint at once.

Recap: pick a colour, draw on the line, the strip follows.

## Reference

| Thing | What it does | Range / default |
|---|---|---|
| Colour buttons | Brush colour: Pink (255, 107, 184), Orange (255, 170, 96), Yellow (255, 225, 101), Green (97, 228, 180), Blue (110, 170, 255) | Pink at start |
| Brush | A circle with a radius of 42 screen pixels, soft-edged (falloff 1, linear) (`PlaygroundUI._ensure_map`); its size on the strip depends on the shape's scale on screen | about 15 LEDs at a touch, brightest in the middle and fading to the edges, on a straight 300-LED strip |
| Fingers | Up to two paint at once; their strokes are never joined | 2 painting, 10 tracked |

## Good to know
- Painting over a colour replaces it in the middle of the brush and mixes the two at its edges (`src/effects/spatial_effects.py` `PaintOnTouchEffect.paint_segment`: `rgb = rgb * (1 - m) + colour * m`, brightness = the larger of the two).
- A stroke that leaves the drawing well lifts the brush; coming back in starts a new stroke, so it is not joined to where it left (`src/ui/themes/playground.py` `PlaygroundUI._stamp`).
- A touch that starts on a colour button acts on it; a touch that starts in the well and slides over the buttons does not press them (`PlaygroundUI._stamp`: outside the well lifts the brush; `PlaygroundUI.handle_event`: a contact's role is fixed at finger-down).
- Painted light is locked: it never decays (`PaintOnTouchEffect.locked`, set in `PlaygroundUI._activate_paint`).
- While the light is on, the colour on the screen and on the strip is the colour times the brightness (150 of 255 by default), and the strip also gets the supply cap (29 % on 300 LEDs at 5.6 A). While the light is off, the screen shows the drawing at full paint colour and the strip stays dark (`PlaygroundUI.render`). See [video 5a](05-grownups-brightness.md).
- A third finger on the well is ignored for its whole touch. Its role is fixed when it lands, and only two fingers paint at once (`PlaygroundUI.handle_event`, `contacts`, `_painters < 2`).
