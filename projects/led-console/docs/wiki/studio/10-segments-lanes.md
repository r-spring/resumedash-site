# Studio 10: SEGMENTS, the lanes

## Videos

| Part | Video | Length | Captions | Script |
|---|---|---|---|---|
| 10a Lanes, on/off and ADD | [10a-lane-list-and-add.mp4](https://github.com/bottobot/ResumeDash/releases/download/led-console-v1.0/studio-10a-lane-list-and-add.mp4) | 2:14 | [srt](../../videos/studio/10a-lane-list-and-add.srt) | [md](../../videos/studio/10a-lane-list-and-add.md) |
| 10b Deleting lanes | [10b-deleting-lanes.mp4](https://github.com/bottobot/ResumeDash/releases/download/led-console-v1.0/studio-10b-deleting-lanes.mp4) | 1:24 | [srt](../../videos/studio/10b-deleting-lanes.srt) | [md](../../videos/studio/10b-deleting-lanes.md) |
| 10c Naming a lane | [10c-naming-lanes.mp4](https://github.com/bottobot/ResumeDash/releases/download/led-console-v1.0/studio-10c-naming-lanes.mp4) | 2:09 | [srt](../../videos/studio/10c-naming-lanes.srt) | [md](../../videos/studio/10c-naming-lanes.md) |

A **lane** (Studio also calls it a **segment**) is one stretch of the strip: a run of LEDs with its own row on the SHOW page's timeline, where its blocks of light are placed. A lane plays blocks: stretches of light on its row. Lanes let each part of a room (a shelf, a doorway, the space behind the TV) play its own light. A show has between one and six lanes. The left half of the SEGMENTS page is the lane list: here you select a lane, switch it off and on, add, delete and rename lanes. The sliders and buttons on the right shape the selected lane (video 11); which lane wins where lanes overlap, and the ALL lane, are video 12.

## Steps

### 10a Lanes, on/off and ADD
The video starts from a show with two lanes: Left on LEDs 0 to 100 (solid red) and Right on LEDs 200 to 300 (solid blue). LEDs 100 to 200 belong to no lane and are dark.

1. Tap **SEGMENTS** (the page tabs on the left). The lane list shows one button per lane, numbered in list order (`1  Left`, `2  Right`).
2. Tap **2  Right**. Its button turns blue: it is selected. START and STOP LED on the right now show its LEDs (200 and 300), and every slider and button on the right acts on it.
3. Tap the **green square** beside Right. It turns red: Right is off, and its LEDs 200 to 300 go dark.
4. Tap **SHOW**. Right's row is dimmed and its second line reads `200–300  OFF`. Its blocks are kept: use it to rest one area.
5. Tap **SEGMENTS**. ADD makes a lane on LEDs that no lane owns.
6. Tap **ADD**. Lane 3 joins the bottom of the list, selected, on LEDs 100 to 200: the longest run of LEDs no lane owns. It is not Right's LEDs, because an off lane still owns its LEDs. Lane 3 has no blocks yet, so it stays dark.
7. Tap Right's **red square**. Right is back on: it fades in over its block's FADE (3 s here), while switching it off was instant.
8. Tap **SHOW**. Lane 3 has its own row.
9. Tap the Lane 3 row. A block appears, and its editor opens.
10. Tap **Rainbow**.
11. Tap **DONE**. Lane 3 lights the middle. In the videos, an amber POWER LIMIT label appears here: the console dims the strip to protect the power supply.
12. Tap **SEGMENTS**.
13. Tap **2  Right**.
14. Tap **ADD**. No LEDs are free, so ADD halves the selected lane, and says so: "no free LEDs: Right gave its second half". Right keeps 200 to 250, and the new Lane 4 gets 250 to 300. Lane 4 has no blocks, so that half goes dark.
15. Tap **ADD** three times. The first two add Lane 5 and Lane 6, each halving the lane selected at the time, the newest one: "no free LEDs: Lane 4 gave its second half", then "no free LEDs: Lane 5 gave its second half". The third is refused: "six lanes is the desk's limit".
16. Tap **SHOW**: six rows, in list order.
17. Tap the name **Right** at the left end of its row: SEGMENTS opens with Right selected. Add a lane for each area: a shelf, a door, a window.

### 10b Deleting lanes
The video starts on the SHOW page with four lanes: Left on LEDs 0 to 100 (red), Middle on LEDs 100 to 200 (two rainbow blocks), Right on LEDs 200 to 250 (blue) and Lane 4 on LEDs 250 to 300, with no blocks.

1. Tap the name **Lane 4**: SEGMENTS opens with Lane 4 selected.
2. Tap **DEL**. It turns red, and "tap DEL again to delete Lane 4" appears: it is armed. After 3 seconds it is grey again and the message goes, and nothing is deleted.
3. Tap **DEL**. It arms again (red); nothing is deleted yet.
4. Tap **3  Right**. Right's DEL is grey: arming belongs to one lane.
5. Tap **4  Lane 4** again, before deleting it.
6. Tap **DEL** twice. Lane 4 is gone from the list: "lane and 0 blocks deleted" counts the blocks that went with it.
7. Tap **2  Middle**.
8. Tap **DEL** twice. "lane and 2 blocks deleted": its blocks went with it. Its LEDs go to no other lane; they stay dark.
9. Tap **SHOW**: two rows are left, Left and Right.
10. Tap the name **Right**.
11. Tap **DEL** twice. "lane and 1 block deleted": only Left is left.
12. Tap **DEL**. Refused: "the desk keeps one lane". A show keeps at least one lane.

To keep the blocks, switch the lane off instead (video 10a).

### 10c Naming a lane
Name lanes after what they light: the timeline reads like the room. The video starts on SEGMENTS with three lanes, Left (red), Lane 2 (rainbow) and Right (blue); Lane 2 is selected.

1. Tap **NAME** (under the list). The touch keyboard opens on the lane's name, in the box at the top.
2. Tap **clear**: the box is empty in one tap.
3. Tap **done**. An empty name is ignored: Lane 2 stays.
4. Tap **NAME** again.
5. Tap **clear**.
6. Tap **space** twice.
7. Tap **done**. A name of only spaces is ignored too: Lane 2 stays.
8. Tap **NAME**.
9. Tap **clear**.
10. Tap **shift**.
11. Tap **P**. Shift gives one capital, then turns itself off.
12. Type `orch` and a space.
13. Tap **123**: the page of digits and symbols (**ABC** goes back to letters).
14. Tap **2**.
15. Tap **done**. The list reads `2  Porch 2`.
16. Tap **SHOW**. Its timeline row has the new name too.
17. Tap the name **Porch 2**: SEGMENTS opens with it selected.
18. Tap **NAME**.
19. Tap **clear**.
20. Type `Kitchen window left sides`. The last `s` is refused: a name holds 24 characters at most. The name box's edge turns amber, FULL shows at its right end, and the amber line "24 CHARACTERS IS THE LIMIT" appears while the name is full.
21. Tap **done**. The list shows as much of the name as fits its button.
22. Tap **NAME**.
23. Tap **clear**.
24. Type `Oops`. The box reads Oops.
25. Tap **cancel**. Cancel keeps the old name, so the list still reads the long name, not Oops.
26. Tap **SHOW**. The row shows the long name, cut to fit the row.

## Reference

| On screen | Where | What it does | Range and default |
|---|---|---|---|
| Lane button `N  name` | SEGMENTS, the list on the left | Tap: selects the lane (blue). The controls on the right act on the selected lane. | 1 to 6 lanes |
| On/off square | right of each lane button | Tap: switches the lane on (green) or off (red). An off lane paints nothing; its blocks and settings stay. | on |
| ADD | under the list, left | Adds a lane over the longest run of LEDs no lane owns (an off lane still owns its LEDs); with none free, over the second half of the selected lane (which keeps the first half). The new lane is named `Lane N` (see Good to know), has no blocks and default settings, goes to the bottom of the list and is selected. | up to 6 lanes |
| DEL | under the list, middle | Deletes the selected lane and all its blocks, on a second tap within 3 s. Red while armed. | the last lane cannot be deleted |
| NAME | under the list, right | Opens the touch keyboard on the selected lane's name. | up to 24 characters |
| Keyboard: clear | between the name box and cancel | Empties the name box in one tap. | |
| Keyboard: done / cancel | bottom right / top right | done saves (an empty box, or only spaces, keeps the old name); cancel keeps the old name. | |
| Keyboard: shift, 123 / ABC, space, backspace | keyboard | One capital; symbols page / letters page; a space; delete the last character. | |
| Lane name on a timeline row | SHOW page, left end of each row | Shows the lane's name and its LEDs (first LED and the LED after the last, for example `200–300`). An off lane's row is dimmed and its second line ends `OFF`. Tap: SEGMENTS with that lane selected. | |

## Good to know
- **Messages** (each shows for 3 s): "six lanes is the desk's limit" (ADD with six lanes); "no free LEDs: *name* gave its second half" (ADD split a lane); "no free LEDs to split" (ADD when every LED is taken and the selected lane is one LED long, so it cannot be halved); "tap DEL again to delete *name*"; "lane and 1 block deleted" for one block, "lane and N blocks deleted" otherwise; "the desk keeps one lane". (`ui.py`, `_apply`, actions `add` and `del`; `host.py`, `TOAST_S`.)
- **ADD looks at every lane, on or off,** when it searches for free LEDs, and moves LEDs between lanes only in the split case. Deleting a lane gives its LEDs to no one: they stay dark until a lane covers them. (`show.py`, `add_lane`, `delete_lane`.)
- **New lanes always go to the bottom of the list,** so they paint over the lanes before them where they overlap (video 12a). There is no control to reorder lanes. (`show.py`, `add_lane`.)
- **New lane names** are `Lane N`, where N starts at the number of lanes after the new one is added and counts up to the first number no other name uses. Generated names never repeat, even after deletions. (`show.py`, `free_name`, `add_lane`.)
- **After a delete** the selection stays at the same place in the list (the lane that moved up into it, or the new last lane). (`ui.py`, `lane`.)
- **An off lane looks different on the SHOW page.** Its row is drawn dimmed, with a grey swatch and dim text, and its second line ends `OFF`; on SEGMENTS only the red square shows that it is off. Its blocks can still be added and edited. Switching it back on fades it in over its block's FADE time; switching it off is a hard cut. (`timeline.py`, `_head_span`, `draw`; `engine.py`, `_refresh`, `compute`.)
- **DEL's confirm is per lane** and lasts 3 s (`ui.py`, `CONFIRM_S`, `_confirm`): arming DEL on one lane and then tapping DEL on another only arms the other.
- **Names** are cut to 24 characters and trimmed of spaces at the ends; done with an empty box, or only spaces, keeps the old name (`ui.py`, `_apply`, `name`; `prompt.py`, `MAX_LEN`). The keyboard's keys act when the finger lifts (`multi/osk.py`, `handle`). A letter refused because the name is full turns the name box's edge amber and shows FULL until the next key (`multi/osk.py`, `FULL_TAG`; `prompt.py`, `draw`).
- **Saving:** every change is saved by itself a moment after the finger lifts, like every show edit (`ui.py`, `edited`).
