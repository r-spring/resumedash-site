# Light Playground 6: Shape setup

| Part | Video | Length |
|---|---|---|
| 6a Shape presets | [06a-shape-presets.mp4](https://github.com/bottobot/ResumeDash/releases/download/led-console-v1.0/playground-06a-shape-presets.mp4) · [captions](../../videos/playground/06a-shape-presets.srt) · [script](../../videos/playground/06a-shape-presets.md) | 1:51 |
| 6b Drawing a shape, Reverse, Cancel | [06b-draw-a-shape.mp4](https://github.com/bottobot/ResumeDash/releases/download/led-console-v1.0/playground-06b-draw-a-shape.mp4) · [captions](../../videos/playground/06b-draw-a-shape.srt) · [script](../../videos/playground/06b-draw-a-shape.md) | 1:24 |
| 6c Points and Undo shape | [06c-points.mp4](https://github.com/bottobot/ResumeDash/releases/download/led-console-v1.0/playground-06c-points.mp4) · [captions](../../videos/playground/06c-points.srt) · [script](../../videos/playground/06c-points.md) | 1:35 |

Shape setup tells Playground how the strip is laid out in the room: a path from the strip's start to its end. The child page draws the light tube in that shape, so a child drawing on the screen lights the LEDs that are really there; Rings, Wave and Plasma also follow it. Nothing changes until Use shape.

## Steps

### 6a: Shape presets
1. Tap Grown-ups.
2. Tap Shape setup. The drawing area shows the draft, the strip's path, with START and END.
3. Tap Presets. Seven ready-made shapes.
4. Tap Back. Back returns with the draft unchanged.
5. Tap Presets.
6. Tap Ellipse. A flattened ring.
7. Tap Presets.
8. Tap Spiral. Three turns, starting in the middle.
9. Tap Presets.
10. Tap Wave. Two full waves across.
11. Tap Presets.
12. Tap Zig-zag. Five rows, back and forth.
13. Tap Presets.
14. Tap S-curve. One bend up, one bend down.
15. Tap Presets.
16. Tap Circle. The draft is a circle. The strip has not changed yet.
17. Tap Use shape. The status line reads "Shape saved.", and the page is back on Grown-ups.
18. Tap Done. The light tube is a circle now.
19. Tap Blue.
20. Draw across the top of the circle. The top of the circle is three-quarters along the strip. Match the real strip, and a drawing lands where the LEDs are.
21. Tap Effects.
22. Tap Rings. On a circle every LED is the same distance from the middle, so Rings lights the whole strip together, pulsing.

Recap: Presets, a shape, Use shape.

### 6b: Drawing a shape, Reverse, Cancel
1. Tap Grown-ups.
2. Tap Shape setup. Draw is on: a drag draws a new path.
3. Draw a hump from left to right. The draft follows the finger. START is where you began.
4. Tap once in the panel. The tap is refused: "Draw a line, not just a tap." The draft stays.
5. Tap Reverse. START and END swap: START is on the right now.
6. Tap Use shape.
7. Tap Done. The light tube is the hump.
8. Draw on the left end. The far end of the strip lights, because START is on the right. Use Reverse when the strip is wired from the other side.
9. Tap Grown-ups.
10. Tap Shape setup.
11. Tap Presets.
12. Tap Line. The draft is a straight line now.
13. Tap Cancel.
14. Tap Done. The tube is still the hump: Cancel threw the draft away.

Recap: draw the path, Reverse if the strip is wired the other way, Use shape to keep it.

### 6c: Points and Undo shape
1. Tap Grown-ups.
2. Tap Shape setup.
3. Tap Points. White dots appear along the path: nine dots, plus END.
4. Drag the middle dot up. The path bends through the dot.
5. Tap empty space, low on the right. A new dot is joined on after END: the path gets longer.
6. Tap Undo shape. The new dot is gone.
7. Tap Undo shape again. Nothing more: Undo shape goes back one step only.
8. Tap Use shape.
9. Tap Done. The tube has a peak in the middle.
10. Draw over the peak. The middle of the strip lights.
11. Tap Grown-ups.
12. Tap Shape setup.
13. Tap Points. The path now has 64 dots along it, the most a path can have.
14. Tap empty space, far from every dot. Refused: "64 points maximum. Move a point or draw a new path." But the nearest dot still jumped to the tap.
15. Tap Undo shape. It puts the dot back.
16. Tap Draw. The dots go, and the status reads "Drag one finger to draw." A drag draws a new path again.
17. Tap Cancel.

Recap: Points to move dots, Undo shape for one step back, Use shape to keep it.

## Reference

| Control | What it does |
|---|---|
| Draw | Drag one finger to draw a new path, START where you begin. A tap (under 0.005 of the area's width of travel) is refused. |
| Points | Shows dots along the path (every eighth of it, plus the end). Drag a dot to move it; tap more than 40 pixels from any dot to add one after the last. 64 dots at most ("64 points maximum. Move a point or draw a new path."). |
| Presets | Choose a shape page: Line, Circle, Ellipse, Spiral, Wave (sine), Zig-zag, S-curve. The labels are in `src/ui/playground_tools.py` `PRESETS`; the shapes are in `src/shape_map.py` `PRESETS`. Back returns without choosing. |
| Reverse | Swaps the path's ends: LED 0 moves to the other end. |
| Undo shape | Takes back the last change (a stroke, a dot moved or added, a preset, Reverse). One step. |
| Use shape | Saves the draft as the shape named "Playground" and makes it the strip's shape; back to the menu with "Shape saved." |
| Cancel | Back to the menu; the draft is thrown away. |

## Good to know
- A drawn path, and a path made with Points, is resampled to one point per LED by length (`shape_map.from_stroke`, `shape_map.from_waypoints`), so LEDs are spread evenly along it whatever speed the finger moved at.
- Ellipse, Spiral, Wave and S-curve are sampled by angle or by x instead (`shape_map.preset_*`) and installed unchanged. Their LEDs are not spread evenly by length: on a spiral the LEDs bunch towards the centre.
- The child page fits the shape to the drawing well with the same scale both ways, so a circle stays round (`PlaygroundUI._ensure_map`). The brush radius is 42 px, scaled by `unit` and never below 32 px (`radius_px = max(32, round(42 * unit))`). On a small or tightly wound shape, the brush covers more LEDs.
- A shape change keeps the drawing on the same LEDs (the colours belong to LED numbers, not places), clears Undo, and lifts any finger (`_ensure_map`).
- Any finger-down in the drawing area replaces the undo step, including a refused tap (`PlaygroundTools.handle_event` → `_snapshot_draft`).
- A preset chosen while Points is selected gets its dots at once (`PlaygroundTools.action` presets branch → `_seed_waypoints`).
- At 64 dots, a tap far from every dot is refused, but the nearest dot still moves to where the finger landed, and dragging moves it on (possible bug). The tap's role becomes the nearest dot's vertex, and `_move_vertex(index, point)` runs (`PlaygroundTools.handle_event`, MOUSEBUTTONDOWN, `len(self.waypoints) < 64` else-branch). Undo shape puts it back, because the snapshot was taken at that finger-down.
- The shape is saved in `state.json` and in every saved drawing; a loaded drawing brings its own shape back ([video 7](07-save-load.md)).
