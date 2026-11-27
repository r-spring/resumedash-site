# Little Painter 3: Choosing colours

| Part | Video | Length |
|---|---|---|
| 3 | [03-colours.mp4](https://github.com/bottobot/ResumeDash/releases/download/led-console-v1.0/little_painter-03-colours.mp4) · [captions](../../videos/little_painter/03-colours.srt) · [script](../../videos/little_painter/03-colours.md) | 1:50 |

The colour wheel (right) picks the colour; the shade bar under it makes that colour darker or lighter. Between them every colour is one or two touches away, including black, greys, browns and pastels.

## Steps
1. Tap green at the rim of the wheel. The round, crayon and spray icons and the size knob turn green. The rainbow icon does not change. Draw.
2. Draw.
3. Tap green near the middle of the wheel. Draw.
4. Nearer the middle: paler.
5. Drag round the wheel. The colour follows the finger, and the brushes change as it goes.
6. Tap green at the rim again.
7. Drag the shade bar left.
8. Draw. Left on the bar: darker, down to black at the end.
9. Drag the bar right.
10. Draw. Right: lighter, up to white. The middle is the colour itself.
11. Tap red on the wheel. A new colour starts back in the middle of the bar.
12. For brown, tap orange.
13. Tap the bar, to the left of the knob.
14. Draw. Brown, for tree trunks and teddies. A tap on the bar works as well as a drag.
15. For black, drag the bar to the far left.
16. Draw. Black, from any colour.
17. For greys, tap the white middle of the wheel. The knob turns white too: that is the brush, not the ERASER.
18. Drag the bar partway left.
19. Draw. Grey: white, made darker on the bar.

Recap: wheel for the colour, bar for darker or lighter.

## Reference

| On screen | Where | Does | Range, default |
|---|---|---|---|
| Colour wheel | Right | Hue by angle round the wheel; full colour at the rim, white in the middle. A ring marks the choice. Dragging changes the colour continuously; a tap picks it at once | starts at a strong red-pink |
| Shade bar | Under the wheel | Left end black, middle the colour, right end white. Its knob is filled with the current colour. A tap sets it at once, as does a drag | middle |

## Good to know
- Dragging round the wheel changes the colour continuously (`wheel.ColorWheel.pick_wheel`). A tap on the shade bar sets the shade at once (`wheel.ColorWheel.pick_bar`).
- The very middle of the wheel is white. Greys are that white made darker on the bar. Black is the bar's far left, from any colour: at the far left every channel is multiplied by 0 (`wheel.shade`).
- A tap on the wheel always resets the shade bar to the middle: "a new colour starts as itself, not as the old shade" (`wheel.ColorWheel.pick_wheel`).
- Touches up to 10 px outside the wheel's rim still count as the rim, and up to 10 px above or below the bar count as the bar (`wheel.EDGE_GRACE`).
- The colour travels with her: switching mode keeps it (`main.App.set_mode`).
- The rainbow brush ignores the wheel (`paint.RAINBOW_PX`, `paint.Canvas._segment`).
- With white chosen the size knob is white, like the ERASER's; the edged brush button shows which is in use (`ui.brush_icon`, `ui.size_slider`).
