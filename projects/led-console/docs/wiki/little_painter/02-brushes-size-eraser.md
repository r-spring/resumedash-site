# Little Painter 2: Brushes, size and the ERASER

| Part | Video | Length |
|---|---|---|
| 2 | [02-brushes-size-eraser.mp4](https://github.com/bottobot/ResumeDash/releases/download/led-console-v1.0/little_painter-02-brushes-size-eraser.mp4) · [captions](../../videos/little_painter/02-brushes-size-eraser.srt) · [script](../../videos/little_painter/02-brushes-size-eraser.md) | 2:03 |

The four brushes (left, two by two) each leave a different mark. The size slider under them sets how thick the brush paints, and the ERASER paints white paper back with a size of its own.

## Steps
1. Draw with the round brush (chosen at start). Round: a smooth, solid line.
2. Tap the crayon.
3. Draw. Crayon: waxy, with paper showing through.
4. Tap the spray can.
5. Draw. Spray: a mist of dots.
6. Press and hold the finger still. Held still, the spray keeps spraying, and the spot fills in.
7. Tap the rainbow.
8. Draw. Rainbow: the colour changes as the finger travels. It ignores the colour wheel; the other three brushes use it.
9. Tap CLEAR.
10. Tap the round brush. The size knob is the brush at its real size, in its colour.
11. Drag the knob right. While the finger is down, the page shows that size.
12. Draw. The biggest brush: for filling big shapes fast.
13. Drag the knob all the way left.
14. Draw. The smallest: for faces and details.
15. Drag the knob to a small size (8 px).
16. Tap ERASER. The knob turns white and jumps to the ERASER's own size, 24 px.
17. Rub across both lines. It paints white paper back.
18. Drag the knob right. The ERASER's size shows in white while the finger is down.
19. Tap the round brush. It is back at the small size it had: each keeps its own size.

Recap: tap a brush, drag the knob for size, ERASER rubs out.

## Reference

| On screen | Where | Does | Range, default |
|---|---|---|---|
| Round brush (filled circle icon) | Left, top left | Solid line in the chosen colour | chosen at start |
| Crayon (crayon icon) | Left, top right | Waxy dabs: each dab paints about 60 % of its circle, partly see-through; overlapping dabs fill in, leaving specks of paper (`paint.crayon_stamp`, `paint.Canvas._segment`) | |
| Spray (dots icon) | Left, second row left | Random dots in the brush circle; keeps spraying while held still | |
| Rainbow (rainbow icon) | Left, second row right | Hue changes with finger travel: one trip round the rainbow per 400 px | ignores the wheel |
| ERASER | Left, under the brushes | Paints white paper back | own size, starts 24 px |
| Size slider | Left, under ERASER | Brush radius | 3 to 44 px; brush starts 14 px |

## Good to know
- The icons are drawn in the current colour, so the brush panel shows the colour of the next stroke. The round icon has a 3 px ink edge and each spray dot an ink ring, so every colour shows, white included (`ui.brush_icon`).
- With the ERASER chosen, the size knob and the size shown while dragging are white (`ui.size_ghost`, `ui.size_slider` with `eraser=True`).
- The slider is not linear: the small sizes get finer steps (`ui.SLIDER_CURVE` 1.6, `ui.slider_radius`).
- Brushes and the eraser keep separate sizes; switching between them restores each one's size (`main.App._slide`, `App._tap`).
- A fast finger still leaves an unbroken line: strokes are filled in with dabs between touch points (`paint.Canvas._segment`).
- On a colouring page the ERASER removes paint, never the page's lines. The lines are a separate layer drawn on top (`main.App.render`, `pages.outline`).
- Several fingers can paint at once, each as its own stroke; UNDO takes them back together (`paint.Canvas` per-pointer strokes, `paint.Canvas.begin`). The videos show one finger only.
