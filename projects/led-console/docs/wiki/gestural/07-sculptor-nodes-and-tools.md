# Gestural 7: Reshaping Track 1 in Spline Sculptor

Video: [07-sculptor-nodes-and-tools.mp4](https://github.com/bottobot/ResumeDash/releases/download/led-console-v1.0/gestural-07-sculptor-nodes-and-tools.mp4) (1:53) · [captions](../../videos/gestural/07-sculptor-nodes-and-tools.srt) · [script](../../videos/gestural/07-sculptor-nodes-and-tools.md)

**2 SCULPTOR** shows Track 1's loop as a curve. Across is time in the loop; up is the place on the strip. Each node is a point the light visits, and the strip follows as you edit. Sculptor edits Track 1 only, and the strip keeps playing all four loops. Select is lit at start: drag a node to move that point. The loop in this example laps every 16 seconds, so each change is easy to follow.

## Steps
1. Drag the top node down. Instead of reaching the right side, the light now stays on the left.
2. Tap empty canvas and drag up. A new node is added: once a lap the light now runs out to the right.
3. Tap `Scale`. Scale stretches or squeezes the whole curve about the middle.
4. Drag a node down a little. Every node, and every width, squeezes toward the middle, so the light keeps to the middle of the strip.
5. Tap `Distort`. Distort moves a node and its neighbours in time, less the further away.
6. Drag a node up. Its neighbours rise with it; nodes a quarter loop away stay put. The light reaches right again.
7. Tap `Smooth`. Smooth pulls every node toward its neighbours, ends included.
8. Tap the canvas twice. Each tap flattens the whole curve: the light no longer reaches the right.

Recap: Select moves and adds; Scale, Distort and Smooth reshape many nodes.

## Reference
| Tool or control | Where | What it does | Range | Default |
|---|---|---|---|---|
| `Select` | Left panel, first tool | Drag a node within 14 px to move it. Tap empty canvas to add a node, with width 0.08 (`_handle_editor_click`). | 14 px grab radius | Selected at start |
| `Smooth` | Left panel, second tool | Each tap on the canvas pulls every node toward the midpoint of its neighbours, ends included, by the Spline Smoothing setting × 0.45. Positions stay within 0.02 to 0.98 (`_apply_jitter_smoothing_filter`). At 0 % it does nothing. | Strength: the Spline Smoothing slider (page 8) | — |
| `Distort` | Left panel, third tool | Drag from within 14 px of a node. Nodes within a quarter loop (0.25) of it move with the drag, less the further away, in a straight-line falloff (`_handle_node_drag`). | 0.25 of the loop | — |
| `Scale` | Left panel, fourth tool | Drag from within 14 px of a node. Every node's position scales about the middle (0.5), and so does every width, by 1 + 4 × drag, clamped to 0.25 to 4. Drag up to stretch, down to squeeze. | 0.25 to 4 × | — |
| Delete or Backspace | Keyboard | Removes the selected node, while more than two remain (`handle_event`). | — | — |
| Mouse wheel | With a node selected | Changes that node's width by 0.01 a notch (`handle_event`). | 0.02 to 0.25 | — |
| ACTIVE SPLINES | Left panel, below the tools | The four loops by number and name, each in its colour. Track 1 is lit, as the one being edited (`_spline_entries`). | — | — |

## Good to know
- Sculptor edits Track 1 only (`compositor.tracks[0]`, `ui/spline_sculptor.py` `SplineSculptorLab`). The strip plays the Looper's four-track mix times MASTER, so Tracks 2 to 4 keep sounding (`main.py` `_strip_frame`). To see Track 1 alone, mute or solo the others (page 4).
- The editor's playhead line and bead follow the light: they include LOOP SPEED, Reverse, PHASE SHIFT and the QUANTIZE hold. The timeline ruler below keeps the plain clock (`ui/spline_sculptor.py` `_draw_editor_playhead`).
- Leaving Sculptor does not move the console clock: the BAR readout carries on where it was (`ui/spline_sculptor.py` `update`).
- The editor's ribbon uses Track 1's colour, and ACTIVE SPLINES names each loop in its colour (`ui/spline_sculptor.py` `_spline_entries`).
