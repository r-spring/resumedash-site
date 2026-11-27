# Studio 9: FADE, DUP, DELETE and DONE

When a block is selected on the SHOW page, the block editor opens on the right. Its top part changes with the EFFECT and COLOR tabs (videos 6 to 8), but its bottom row is always the same: the **FADE** slider, which sets how smoothly the strip changes into this block, and three buttons: **DUP** copies the block, **DELETE** removes it (with a second tap to confirm), and **DONE** closes the editor.

## Videos

| Part | Video | Length | Captions | Script |
|---|---|---|---|---|
| 9a: FADE | [09a-fade.mp4](https://github.com/bottobot/ResumeDash/releases/download/led-console-v1.0/studio-09a-fade.mp4) | 1:52 | [srt](../../videos/studio/09a-fade.srt) | [md](../../videos/studio/09a-fade.md) |
| 9b: DUP, DELETE and DONE | [09b-dup-delete-done.mp4](https://github.com/bottobot/ResumeDash/releases/download/led-console-v1.0/studio-09b-dup-delete-done.mp4) | 2:01 | [srt](../../videos/studio/09b-dup-delete-done.srt) | [md](../../videos/studio/09b-dup-delete-done.md) |

## Steps
Both parts use a 30-second show with one lane over the whole strip: a red block from 0 to 10 s, a blue block from 10 to 20 s, then 10 seconds with no block. Both blocks are steady Solid colours, set up before filming; the show is playing. Tap a block to select it: the editor opens on the right, and its bottom row is FADE, DUP, DELETE, DONE on both tabs.

### 9a: FADE
The red block's FADE is 0; the blue block has the default 0.5 s.
1. Tap the blue block. FADE, the amber slider, runs from 0 to 5 seconds. A new block's FADE is 0.5 s.
2. Drag FADE to 0. Its readout says `0.0s`.
3. Tap the ruler at 7 s. Blue's FADE is 0.0 s: at 10 s the strip turns from red to blue in one frame.
4. Tap the ruler at 18 s. At 20 s, into the gap, the strip goes dark at once.
5. Drag FADE to 5. Its readout says `5.0s`.
6. Tap the ruler at 7 s. Blue's FADE is 5.0 s. At 10 s red starts to blend, through purple, to full blue at 15 s. The fade belongs to the block being faded into. Into a gap the strip fades to dark over the ending block's FADE, here 5 s.
7. Tap the ruler at 14 s. The strip goes straight to blue: a ruler tap never fades.
8. Tap the ruler at 25 s. In the gap, the strip is dark. At 30 s the show loops back into red, whose own FADE is 0: a cut, with no fade.
9. Tap the ruler at 2 s. Off camera, the video cuts blue to 1 s, keeps its FADE at 5 s, and puts a plain blue block (FADE 0) after it. Now red to blue takes 1 s, not 5: full blue by 11 s. A fade never lasts longer than its block.

Use 0 for a cut on a beat, and a long fade for a slow change of mood.

### 9b: DUP, DELETE and DONE
Both blocks have FADE 0 here, so every change is a sharp edge.
1. Tap the red block. DUP copies the selected block: same effect, colours, SPEED, INTENSITY, palette and FADE.
2. Tap DUP. There is no room right after red, so the copy fills the first gap, 20 to 30 s, and is selected (blue outline).
3. Tap the ruler at 17 s. Blue runs until 20 s, then the copy: red again.
4. Tap DUP again. The lane has no gap left, so nothing is added, and "no room on this lane for a copy" appears.
5. Tap the blue block.
6. Tap DELETE. It is armed: tap again to delete. After 3 s the button turns grey again and the message goes, so nothing is deleted.
7. Tap DELETE. It arms again; nothing is deleted yet.
8. Tap the red block. Red's DELETE is grey: arming belongs to one block.
9. Tap the blue block.
10. Tap DELETE twice. The blue block is gone, and the editor closes.
11. Tap the ruler at 8 s. Red runs until 10 s, then the lane is dark: a gap. Deleting is final: there is no undo.
12. Drag the red copy left, to 16 s. That leaves a 6-second gap after the first red block (the copy now runs 16 to 26 s).
13. Tap the first red block.
14. Tap DUP. The copy goes right after red, cut to 6 s to fit the gap: 10 to 16 s.
15. Tap DONE. The editor closes and the timeline gets its full width back.
16. Tap the ruler at 8 s. Red runs straight through 10 s: the gap is filled. Use DUP to repeat a look later in the show.
17. Off camera, two more lanes over the whole strip were switched off and filled with one-second blocks until the show held 64. Tap the first red block.
18. Tap DUP. Refused: "sixty-four blocks is the show's limit" appears.

## Reference

| On screen | Where | What it does | Range and default |
|---|---|---|---|
| FADE | editor, bottom row, left; amber slider with the value at its right (`0.5s`) | How long the strip takes to blend into this block when the playhead enters it; also how long it takes to fade to dark when this block is followed by a gap. Press or drag anywhere on the bar. | 0.0 to 5.0 s in 0.1 s steps; 0.5 s for a new block |
| DUP | editor, bottom row | Copies the selected block onto the same lane and selects the copy. | refused when the lane has no gap of 1 s or more, or the show has 64 blocks |
| DELETE | editor, bottom row | First tap arms it (button red, message); a second tap within 3 s deletes the block and closes the editor. | 3 s to confirm |
| DONE | editor, bottom row, right | Deselects the block and closes the editor. | |

Messages:

| Message | When |
|---|---|
| no room on this lane for a copy | DUP found no gap of at least 1 second on the block's lane. |
| sixty-four blocks is the show's limit | DUP with the show already holding 64 blocks. |
| tap DELETE again to delete the block | The first tap on DELETE. |

## Good to know
- **Which fade is used.** When the block under the playhead on a lane changes, that lane crossfades from what it was showing to the new block over the **incoming** block's FADE. Into a gap, it fades to dark over the FADE of the block that just ended (`engine.py`, `ShowEngine.compute`). So the red-to-blue change in video 9a follows the blue block's FADE; the red block's own FADE only matters when the show loops back to it.
- **A fade is never longer than its block:** the crossfade lasts the smaller of FADE and the block's length (`engine.py`, `ShowEngine.compute`).
- **A fade keeps running after STOP.** It is timed by the clock, not by the playhead, so a fade already under way finishes after STOP (`engine.py`, `ShowEngine.compute`).
- **No fade on a jump.** Tapping the ruler (a seek) or loading a show is a hard cut: the strip shows the block the playhead lands in at once (`engine.py`, `seek`, `_cut`). Crossings after that fade as usual; the videos put the playhead a little before each crossing.
- **FADE is rounded** to a tenth of a second (`ui.py`, `_apply`, `ed_fade`); a show file may hold any value from 0 to 5 (`show.py`, `MAX_FADE`).
- **Where DUP puts the copy** (`show.py`, `duplicate_block`): right after the block if at least 1 second is free there; otherwise in the first gap of at least 1 second on the lane, looking from the start of the show and then after each block. If that gap is shorter than the block, the copy is cut to fit it, so a copy can be shorter than the original. The copy gets a new id and is selected (`ui.py`, `_apply`, `ed_dup`).
- **DELETE's confirm is per block** and lasts `CONFIRM_S` = 3 s (`ui.py`, `_confirm`, `_draw_drawer`). The armed button is drawn red with black text. A first tap on another block's DELETE arms that block instead.
- **Deleting is final.** There is no undo; the show file is rewritten a moment later (`ui.py`, `StudioUI.edited`).
- **DONE changes nothing** but the selection (`ui.py`, `select_block`). A tap anywhere that is not a control also deselects (video 5b).
- **The DELETE label.** When the DELETE button is too narrow for its word, it reads DEL (`ui.py`, `_draw_drawer`).
- **Power in video 9a.** On a 300-LED strip, video 9a sets both blocks' INTENSITY to 190 in its set-up, so that the full-strip colours stay under the power limit and the fade is seen without the console dimming the strip.
