# Little Painter 6: The balloon and the 3D model

| Part | Video | Length |
|---|---|---|
| 6 | [06-balloon-and-3d.mp4](https://github.com/bottobot/ResumeDash/releases/download/led-console-v1.0/little_painter-06-balloon-and-3d.mp4) · [captions](../../videos/little_painter/06-balloon-and-3d.srt) · [script](../../videos/little_painter/06-balloon-and-3d.md) | 1:58 |

In FREESTYLE there is nothing to tidy, so DONE! does something else: her drawing puffs up like a balloon and rocks. A 3D button then makes a real 3D model of the drawing and spins it. A finger on the picture tilts the balloon or turns the model. Everything is worked out on the kiosk, offline.

## Steps
1. Tap FREESTYLE.
2. Draw a closed circle.
3. Tap green.
4. Draw a tick.
5. Tap DONE! The drawing puffs up (0.9 s) and rocks side to side until 6 s, then rests. The paper she closed in puffs up too, in a lighter red. A line, like the tick, becomes a round tube. The ring marks the shine.
6. Press, and drag right. Tilted all the way: the shine and the shadow have moved.
7. Keep pressing, and drag left. The balloon tilts the other way, as far as it goes. Further does nothing. Her finger stops the rocking and holds the tilt.
8. Tap BALLOON. It plays again from flat: it puffs up and rocks.
9. Tap 3D. A real 3D model, turning twice round, seen a little from above. The circle is a ball, the tick a tube. Each separate thing turns round its own middle. Then it stops, facing her.
10. Press, and drag right 200 px. A quarter turn: side on.
11. Keep dragging right, to 400 px from where the press began. Half a turn: the back of the model. The tick is reversed.
12. Keep dragging right, to 800 px from where the press began. A whole turn, facing her again: it goes round with no end.
13. Tap AGAIN. AGAIN replays whichever she watched last: here the 3D spin.
14. Tap BACK. Her drawing is back, flat and unchanged.

Recap: DONE! for the balloon, 3D for the model; drag to move them.

## Reference

| On screen | Where | Does |
|---|---|---|
| DONE! | Bottom right (FREESTYLE) | Balloon show. On a blank page the frame lights and no show starts |
| BALLOON | Show, right | Balloon again, from flat |
| 3D | Show, right, above BALLOON | Build and spin the 3D model |
| AGAIN | Show, bottom middle | The last of the two again |
| BACK | Show, bottom left | Back to painting |
| Drag on the picture | Show | Balloon: tilt from -1 to 1; 400 px from upright to full tilt, and no further change. Model: turn with no end stop; 200 px a quarter turn, 400 px half a turn, 800 px a whole turn |

## Good to know
- The drag only works once the show is past its first moment (`App._down`: not while `playing == 'show'`); in FREESTYLE that is at once (`App._play_show` finishes the empty snap straight away).
- A finger on the balloon stops the rocking and holds the tilt (`App._down` sets `playing = None`; `balloon.Balloon.tilt` sets `t` to the end). BALLOON or 3D starts the motion again (`App._play_movie`).
- The balloon's tilt stops at full tilt both ways: dragging further changes nothing (`balloon.Balloon.tilt` clamps to -1..1; `main.SPIN_PX` = 400 px from upright to full tilt).
- The 3D model turns with no end stop: 200 px a quarter turn, 400 px half a turn (its back), 800 px a whole turn (`teddy.Teddy.tilt`, half turns with no clamp; `main.SPIN_PX`).
- The model is built on the first tap of 3D and kept until the show is left (BACK, or a mode button), or until a new DONE! replaces it (`App._show_tap`, `App.leave_show`, `App.finish` sets `self._teddy = None`).
- DONE! on a blank page does not start a show. It lights the frame round the picture for 0.6 s (`App.finish`, `App._nudge`, `NUDGE_SHOW`).
- The balloon and model are drawn at half and a third of full size and scaled up, so edges are soft (`balloon.HALF`, `teddy.SCALE`).
- Dragging stops the automatic rocking or spinning; BALLOON or 3D starts it again (`balloon.Balloon.tilt`, `teddy.Teddy.tilt`, `App._play_movie`).
