# Studio 12: Overlapping lanes and the ALL lane

## Videos

| Part | Video | Length | Captions | Script |
|---|---|---|---|---|
| 12a Which lane wins | [12a-which-lane-wins.mp4](https://github.com/bottobot/ResumeDash/releases/download/led-console-v1.0/studio-12a-which-lane-wins.mp4) | 2:19 | [srt](../../videos/studio/12a-which-lane-wins.srt) | [md](../../videos/studio/12a-which-lane-wins.md) |
| 12b The ALL lane | [12b-all-lane.mp4](https://github.com/bottobot/ResumeDash/releases/download/led-console-v1.0/studio-12b-all-lane.mp4) | 1:42 | [srt](../../videos/studio/12b-all-lane.srt) | [md](../../videos/studio/12b-all-lane.md) |

Lanes may overlap: two lanes can own the same LEDs. Studio then decides what those LEDs show by painting the lanes one after another, in the order of the lane list on the SEGMENTS page, and the later lane wins. The line at the bottom of the SEGMENTS page says it: **LATER PAINTS OVER EARLIER**. Use an overlap to accent one spot: a short lane late in the list over a long lane that lights the whole room. On top of all of them sits the optional **ALL lane**, which covers the whole strip and paints last of all: use it for moments when the whole strip should do one thing (a flash at the start, a warm wash at the end), over whatever the other lanes are doing.

## Steps

### 12a Which lane wins
The video starts from a show with two lanes: Red (LEDs 0 to 199) playing solid red for the whole show, and Blue (LEDs 100 to 299) playing solid blue for the first 20 seconds only, with a FADE of 3 s. LEDs 100 to 199 belong to both. The show is stopped at 5 s.

1. Tap **SEGMENTS**. The rule is that later paints over earlier. Blue is after Red in the list, so Blue wins where they overlap: LEDs 100 to 199 are blue.
2. Tap Blue's **green square**; it turns red. An off lane paints nothing: LEDs 100 to 199 show Red, which was under Blue all along, and LEDs 200 to 299, which no other lane owns, go dark.
3. Tap the **red square**: Blue is on again.
4. Tap **2  Blue**.
5. Drag **SEG BRI** to the left end (0). SEG BRI 0 is not off: Blue paints black over Red, so the overlap is dark, not red.
6. Drag **SEG BRI** back to the right end (255).
7. Drag **SPACE** to 5. SPACE's gaps are black too: Red does not show through them.
8. Drag **SPACE** back to 0.
9. Tap **SHOW**. Blue's block ends at 20 s.
10. Tap the ruler at 17 s.
11. Tap **PLAY**. At 20 s Blue's block ends, and it fades out over its FADE, 3 s here. With no Blue block under the playhead, Red shows again. An empty moment paints nothing: the lanes below show.
12. Tap **STOP**.
13. Tap **SEGMENTS**. No button reorders lanes: a new lane always joins the bottom of the list.
14. Tap **ADD**. No LEDs were free, so ADD took Blue's second half: Blue keeps 100 to 199, and the new Lane 3 gets 200 to 299.
15. Drag **START** to 50. Lane 3 now covers LEDs 50 to 299, over both Red and Blue. It has no block yet, so nothing changes.
16. Drag **STOP LED** to 100. Lane 3 covers LEDs 50 to 99, last in the list. It has no block yet, so nothing changes.
17. Tap **SHOW**.
18. Tap the Lane 3 row at the playhead. A block appears, and its editor opens.
19. Tap **Rainbow**.
20. Tap **DONE**. Lane 3 paints last, so on LEDs 50 to 99 its rainbow covers Red. Use a late, short lane to accent one spot over a wide one.

Recap: later lanes paint over earlier ones; an off lane or an empty moment paints nothing.

### 12b The ALL lane
The video starts from two lanes, Left (LEDs 0 to 149, red) and Right (LEDs 150 to 299, blue), each playing solid for the whole show. The ALL lane is off; the show is stopped at 5 s.

1. Tap **SEGMENTS**.
2. Tap **ALL LANE**. The button turns blue: on. The strip has not changed yet, because the ALL lane has no blocks. It is not in the lane list, so no sliders apply to it.
3. Tap **SHOW**. A new ALL row sits at the top, labelled `0–300`: the whole strip. No blocks yet.
4. Tap the ALL row at 3 s.
5. Tap **Rainbow**.
6. Tap **DONE**. The rainbow covers all 300 LEDs, over both lanes. In the videos an amber label appears here, showing that the console is dimming the strip to protect the power supply. The ALL row is at the top, but it paints last, over every lane.
7. Tap the ruler at 20 s. There is no ALL block here, so the lanes show again.
8. Tap the ruler at 8 s. Back in the block: the rainbow. Use the ALL lane when the whole strip should do one thing: a flash, a wash.
9. Tap **SEGMENTS**.
10. Tap **ALL LANE** to turn it off. The rainbow is gone, and the lanes are uncovered.
11. Tap **SHOW**. The ALL row is hidden.
12. Tap **SEGMENTS**.
13. Tap **ALL LANE** again. The rainbow is back: its block was kept while the ALL lane was off.
14. Tap **SHOWS**.
15. Tap **Three zones**.
16. Tap **LOAD**.
17. Tap **SEGMENTS**. Three zones has ALL LANE off: each show keeps its own switch.

Recap: ALL LANE adds a whole-strip lane that paints over all the others.

## Reference

| On screen | Where | What it does | Default |
|---|---|---|---|
| Lane list order | SEGMENTS, the list on the left | The paint order: lane 1 first, the last lane last. Where lanes overlap, the later one is what you see. | the order lanes were added |
| LATER PAINTS OVER EARLIER | SEGMENTS, bottom of the right-hand side | A reminder of the rule above. Not a button. | |
| On/off square | right of each lane button | Off: the lane paints nothing, so lanes earlier in the list show through. | on |
| ALL LANE | SEGMENTS, right of MIRROR | Turns the show's ALL lane on or off (blue when on). The ALL lane covers all LEDs and paints after every other lane. | off for a new show; on in the factory shows Warm lamp and Ocean drift |
| ALL row | SHOW page, top row, only while ALL LANE is on | The ALL lane's blocks. Add, move, resize and edit blocks on it like any lane. Its name is not a button. | |

## Good to know
- **What a lane paints at a moment** (`engine.py`, `compute`): if it is on and has a block under the playhead, it first clears its whole LED range to black and then draws the effect (so SPACE gaps and SEG BRI 0 are black, and they cover lanes underneath). With no block under the playhead it paints nothing, and what is underneath shows. A block that has just ended still fades out over its FADE, so for that long the lane still shows it, fading.
- **Paint order** is the lane list, then the ALL lane (`engine.py`, `_refresh`). On the SHOW page the ALL row is at the top, but it is painted last (`timeline.py`, `lane_ids`).
- **There is no control to reorder lanes.** A new lane (ADD) always goes to the bottom of the list, so it paints over every lane before it (`show.py`, `add_lane`).
- **The ALL lane has no settings:** it is not in the lane list, so START, STOP LED, OFFSET, GROUP, SPACE, SEG BRI, REV and MIRROR do not apply to it. It is always LEDs 0 to the end, unreversed, at full SEG BRI (`engine.py`, `_refresh`). The master brightness still applies (`host.py`). ADD does not count it when looking for free LEDs (`show.py`, `add_lane`).
- **ALL LANE belongs to the show,** not to the console: each show has its own switch, saved with it (`show.py`, `clean_show`, `all_lane`).
- **Turning ALL LANE off keeps its blocks.** They are hidden from the SHOW page and not painted, and come back when it is turned on again (`ui.py`, `_apply`, `all`; `timeline.py`, `lane_ids`).
- **Leaving a block fades:** when the playhead leaves a block into a gap, the lane fades out over that block's FADE time (0.5 s for a new block), so the lane below appears over that fade (`engine.py`, `compute`). A tap on the ruler is a hard cut (`engine.py`, `seek`).
- **A new block takes the last effect picked** in the editor, Solid at first. Its start is snapped down to the half second after the tap is taken to the tenth, so it never starts after the finger (`show.py`, `snap_down`, `add_block`; `timeline.py`, `Timeline.release`).
