# Studio 5: Blocks on the timeline

A Studio show is built from **blocks** on **lanes**. A lane is one stretch of the strip (a run of LEDs); on the SHOW page each lane is a row, with its name and LEDs on the left and a track running across the show's time. A block is one effect playing on one lane for a stretch of time, from its left edge to its right edge. The **playhead** (the amber line) is the moment the strip shows: each lane shows the block under it, and where a lane has no block that part of the strip is dark. This topic covers putting blocks on the timeline and arranging them: adding, selecting, moving, resizing, the ALL lane and the block limit. What a block plays is set in the block editor (videos 6 to 9).

## Videos

| Part | Video | Length | Captions | Script |
|---|---|---|---|---|
| 5a: Lanes, blocks and adding a block | [05a-adding-blocks.mp4](https://github.com/bottobot/ResumeDash/releases/download/led-console-v1.0/studio-05a-adding-blocks.mp4) | 2:11 | [srt](../../videos/studio/05a-adding-blocks.srt) | [md](../../videos/studio/05a-adding-blocks.md) |
| 5b: Selecting and moving blocks | [05b-select-and-move.mp4](https://github.com/bottobot/ResumeDash/releases/download/led-console-v1.0/studio-05b-select-and-move.mp4) | 2:26 | [srt](../../videos/studio/05b-select-and-move.srt) | [md](../../videos/studio/05b-select-and-move.md) |
| 5c: Changing a block's length | [05c-resize.mp4](https://github.com/bottobot/ResumeDash/releases/download/led-console-v1.0/studio-05c-resize.mp4) | 1:47 | [srt](../../videos/studio/05c-resize.srt) | [md](../../videos/studio/05c-resize.md) |
| 5d: ALL lane, lane names, block limit | [05d-all-lane-and-limits.mp4](https://github.com/bottobot/ResumeDash/releases/download/led-console-v1.0/studio-05d-all-lane-and-limits.mp4) | 1:49 | [srt](../../videos/studio/05d-all-lane-and-limits.srt) | [md](../../videos/studio/05d-all-lane-and-limits.md) |

## Steps
Every part starts from a new 40-second show with two lanes, Left (LEDs 0 to 150) and Right (LEDs 150 to 300), with the ALL lane switched on. A new show has no ALL row: ALL LANE on the SEGMENTS page switches it on (video 12b), and the parts start with it on. Parts b, c and d already hold a few blocks, put there before filming; in b and c they are steady colours (Solid, SPEED 0) so every change is easy to see.

### 5a: Lanes, blocks and adding a block
The show is stopped at 0:00.
1. Tap the Left lane's track at 3 s. A block appears, 10 seconds long, and plays Solid: the last effect picked in the editor, which is Solid on a new desk. Its start is snapped down to the half second, so a tap a little after 3 s (3.2 s in the video) starts it at 3.0 s. It is selected, so the block editor opens on the right.
2. Tap DONE (bottom right of the editor).
3. Tap the ruler (the time scale above the lanes) at 8 s. The playhead is inside the block: the Left half of the strip lights. The Right half has no block, so it stays dark. The colour drifts, because a new Solid block starts at SPEED 128 (video 6a).
4. Tap the ruler at 2 s. The playhead is before the block: the Left half is dark.
5. Tap the Left lane at 20 s.
6. Tap DONE.
7. Tap the Left lane at 16 s. It is only 4 seconds long, because it stops where the next block starts. A new block runs 10 seconds, or up to the next block, whichever is shorter.
8. Tap DONE.
9. Tap the ruler near the start.
10. Tap PLAY. The Left half is dark before the first block, lit for exactly the block's span, dark in the gap, and lit straight through two blocks that touch.
11. Tap the ruler at 29 s. It is dark again until the show loops.
12. Tap STOP.
13. Tap the Left lane at 39.5 s.
14. Tap DONE.
15. Tap the ruler at 39.2 s. The light is on at 39.2 s, because the block starts at 39, before the tap. It is pulled back so that it lasts at least 1 second: 39 to 40 s.

### 5b: Selecting and moving blocks
The Left lane holds red (3 to 13 s), green (16 to 20 s) and blue (20 to 30 s). The show is stopped at 8 s, inside red.
1. Tap the red block. It gets a blue outline (it is selected), and the editor opens: what you change in the editor now changes the red block.
2. Tap the blue block. The outline and the editor move to blue.
3. Tap DONE. Nothing is selected, and the timeline gets its full width back.
4. Tap the red block.
5. Tap an empty part of the editor. The block stays selected: a tap inside the editor never deselects.
6. Tap the corner square (top left) once. The block stays selected.
7. Tap below the lanes, where there is no control. That deselects the block.
8. Tap the red block.
9. Tap the Right lane at 34 s. A tap on empty track adds a block even while one is selected: a block, 34 to 40 s, is added and selected.
10. Tap DONE.
11. Drag along the empty Right lane. Nothing happens: a drag over empty track does not add a block.
12. Drag the blue block right. It keeps its length and now runs from 26 s: 26 to 36 s.
13. Drag green left, onto red. It stops against red, at 13 s: blocks on one lane never overlap, because a lane shows one block at a time. It now runs 13 to 17 s.
14. Tap the ruler at 11 s.
15. Tap PLAY. Red hands straight to green at 13 s. Green ends at 17 s, and the Left half is dark from there. Blue used to start at 20 s; now it waits until 26 s. Moving a block moves when its light comes on.
16. Tap STOP.
17. Drag green half a second to the right (13.5 to 17.5 s), which leaves a half-second gap after red.
18. Tap the gap. Refused: the message "no room for a block there" appears. A new block needs at least 1 second of room.
19. Drag blue far right. It stops with its end at 40 s, the show's end: no block runs past the end. Blue now runs 30 to 40 s.
20. Drag red far left. It stops at 0 s, the show's start: red now runs 0 to 10 s.

### 5c: Changing a block's length
The Left lane holds red (3 to 13 s), green (16 to 20 s), blue (26 to 32 s) and a 1-second yellow block (38 to 39 s). The show is stopped at 6 s, inside red.
1. The right end of a block is its handle, marked with a short grey line. Drag red's handle left to 8 s. The start stays put and the end moves, in half-second steps: red now runs 3 to 8 s.
2. Tap PLAY. Red goes out at 8 s, and the Left half stays dark until green at 16 s.
3. Tap STOP.
4. Drag the handle far left. It stops at 1 second long, the shortest a block can be.
5. Drag the handle far right, over green. It stops where green starts, at 16 s: blocks never overlap.
6. Tap the ruler at 14 s.
7. Tap PLAY. Red now lasts to 16 s and hands straight to green.
8. Tap STOP. A short block's handle is its right half.
9. Tap the yellow block. The editor opens and squeezes the timeline, and the block is now too narrow to have a handle.
10. Drag the yellow block left. Pressed anywhere, it moves (to 33 s), and it is still 1 second long.
11. Tap DONE. The timeline widens again, and the handle is back.
12. Drag yellow's handle far right. It stops at 40 s, the show's end: no block runs past the end.

Use the handle to make a look last longer or end sooner.

### 5d: ALL lane, lane names, block limit
Left has one block (26 to 38 s), Right one (22 to 32 s). The show is stopped at 0:00.
1. Tap the ALL lane at 24 s. A block, 24 to 34 s, is added on the ALL lane and selected.
2. Tap Rainbow. The block is labelled Rainbow, so you will see it at 24 s.
3. Tap DONE.
4. Tap the Right lane at 34 s. It is also Rainbow: a new block gets the last effect picked. It is only 6 seconds long, because the show ends at 40 s.
5. Tap DONE.
6. Tap the ruler at 21 s.
7. Tap PLAY. Right's block lights the right half. At 24 s the ALL block covers the whole strip, and the lanes' blocks still play underneath, hidden. In the videos, an amber label appears over the strip here, showing that the console is dimming it to protect the power supply. At 34 s the ALL block ends, and the lanes show through again.
8. Tap STOP. Use ALL for a moment that should take the whole strip, such as a flash or a finale.
9. Tap the name Right. SEGMENTS opens with Right chosen. Its START and STOP LED (150 and 300) are the LEDs its blocks light. ALL LANE is lit blue because the show's ALL lane is on: the button shows or hides the ALL row (video 12b).
10. Tap SHOW. The ALL row's name is not a button: ALL is always the whole strip.
11. A show holds at most 64 blocks, on all lanes together. The video fills the show to 64 off camera, with one-second blocks, so the strip does not change while it is filled. Then it taps the Left lane at 15 s: nothing is added, and "sixty-four blocks is the show's limit" appears. Delete a block (video 9b) to make room.

## Reference

| On screen | Where | What it does | Range and default |
|---|---|---|---|
| Lane row (name and LED span, then the track) | SHOW page, one row per lane | The lane's blocks over the show's time. The two numbers under the name are its first LED and the LED after its last (`0–150`). | up to 6 lanes, plus ALL |
| ALL row | top row, only while the show's ALL LANE is on (SEGMENTS page) | A lane over the whole strip, painted after (on top of) every other lane. Its name is not a button. | |
| Empty track | any row | Tap: adds a block there and selects it, even while another block is selected. A drag over empty track does nothing. | new block: starts at the tapped time, snapped down to the half second; 10 s or up to the next block; the last effect picked; FADE 0.5 s |
| Block | on a track | Tap: selects it (blue outline) and opens the editor. Drag by the body: moves it in time. Shows a colour stripe (its first colour) at the left end and the effect's name. | start in 0.5 s steps; length 1 s up to the next block or the end of the show, in 0.5 s steps |
| Handle | the right end of a block, marked by a grey grip line | Drag: changes the block's length; the start stays put. | 40 px wide; half the block when narrower than 80 px; none below 24 px |
| Lane name | left end of a row (not ALL) | Tap: SEGMENTS page with that lane chosen. | |
| DONE | block editor, bottom right | Deselects the block and closes the editor (video 9b). | |
| Anywhere that is not a control | e.g. below the lanes | Tap: deselects the block. The editor and the top-left corner square do not deselect. | |

Messages:

| Message | When |
|---|---|
| no room for a block there | You tapped empty track in a gap shorter than 1 second. |
| sixty-four blocks is the show's limit | The show already has 64 blocks, on all its lanes together, and you tapped empty track. |

## Good to know
- **What a new block gets.** Its start is the tapped time, taken to the tenth and then snapped down to the half second: a tap at 3.2 s starts at 3.0 s, one at 0.3 s at 0.0 s, one at 10.4 s at 10.0 s. It never starts after the finger. It runs `NEW_DUR` = 10 s or up to the next block, and near the end of a gap or of the show it is pulled back to give at least `MIN_DUR` = 1 s (`show.py`, `snap_down`, `add_block`, `free_span`). Its effect is the last effect tapped in the editor, remembered across restarts in the desk's state (`ui.py`, `last_effect`, `_save`; `timeline.py`, `Timeline.release`); on a new desk that is Solid. Everything else is the default (`show.py`, `default_block`): SPEED 128, INTENSITY 128, palette Slots, colours #ff7a18 / #120c08 / #fff4e0, FADE 0.5 s.
- **Moves and resizes snap to the nearest half second** (`show.py`, `snap`, `move_block`, `resize_block`).
- **A new Solid block is not steady.** At SPEED 128 Solid drifts round the colour wheel, so the strip changes colour while you watch, even with the show stopped. Set SPEED to 0 for a fixed colour (`mapping.py`, `effect_params`, `hue_drift`).
- **Tap or drag.** A press counts as a tap until the finger has moved 12 pixels sideways (`timeline.py`, `TAP_SLOP`). A drag that starts on a block moves or resizes it; the block keeps the finger's offset, so it does not jump to the finger (`Timeline.press`, `Timeline.drag`). A drag only moves a block; it does not select it.
- **Blocks on one lane never overlap.** Adding, moving, resizing and copying all stay inside the free stretch around the block (`show.py`, `free_span`, `move_block`, `resize_block`). A block cannot be dragged past its neighbour, only up to it. Blocks on different lanes are independent.
- **To show two looks at the same moment, put them on different lanes.**
- **Gaps are dark.** A lane with no block under the playhead paints nothing; an ALL lane with no block under the playhead lets the lanes below show (`engine.py`, `ShowEngine.compute`). When the block under the playhead changes, the lane crossfades over the incoming block's FADE (video 9a), limited to that block's length. Into a gap, the lane fades to dark over the FADE of the block that just ended. A ruler tap is a hard cut.
- **The ALL lane** is painted last, over the whole strip (`engine.py`, `ShowEngine._refresh`), so while it has a block nothing of the other lanes shows; they keep playing underneath.
- **Selection.** A tap on a block selects it. DONE deselects, and so does a press anywhere that is not a control; the editor and the top-left corner square do not deselect (`ui.py`, `StudioUI.handle_event`). A tap on empty track while a block is selected adds a new block and selects that.
- **The editor narrows the timeline.** While a block is selected, the editor takes the right 40 % of the body (`ui.py`, `DRAWER_FRAC`), and the whole show is drawn in what is left, so blocks are narrower and some lose their handle (`timeline.py`, `handle_w`, `HANDLE_W`, `MIN_HANDLE_BLOCK_W`). A 1-second block on a 40-second show loses its handle while the editor is open.
- **Tapping a lane's name** opens SEGMENTS with that lane chosen (`ui.py`, `_apply`, `lane_head`); the ALL row has no such hit (`timeline.py`, `Timeline.hits`).
- **64 blocks** per show (`show.py`, `MAX_BLOCKS`), counted over all lanes. At the limit a tap on empty track shows the message above (`timeline.py`, `Timeline.release`).
- **The show length** limits blocks too: no block runs past the end, and LENGTH -5s is refused ("a block ends after that") while a block ends after the shorter length (`show.py`, `set_length`; video 4b).
- **Saving** is automatic: the show is written a moment after the finger lifts (`ui.py`, `StudioUI.edited`).
