# Studio 14: Building a show from nothing

A complete worked example for a newcomer: a new, empty show becomes "Sunset porch", a 30-second loop with the strip split into two halves, each half playing its own blocks of light. Every step uses only the touchscreen, and each part starts where the one before it ended, so you can follow along on your own console. The four parts use what videos 4 to 13 explain one control at a time.

## Videos

| Part | Video | Length | Captions | Script |
|---|---|---|---|---|
| 14a: A new show with two lanes | [14a-new-show-two-lanes.mp4](https://github.com/bottobot/ResumeDash/releases/download/led-console-v1.0/studio-14a-new-show-two-lanes.mp4) | 1:42 | [srt](../../videos/studio/14a-new-show-two-lanes.srt) | [md](../../videos/studio/14a-new-show-two-lanes.md) |
| 14b: The first blocks | [14b-first-blocks.mp4](https://github.com/bottobot/ResumeDash/releases/download/led-console-v1.0/studio-14b-first-blocks.mp4) | 1:49 | [srt](../../videos/studio/14b-first-blocks.srt) | [md](../../videos/studio/14b-first-blocks.md) |
| 14c: Filling both lanes | [14c-both-lanes.mp4](https://github.com/bottobot/ResumeDash/releases/download/led-console-v1.0/studio-14c-both-lanes.mp4) | 1:43 | [srt](../../videos/studio/14c-both-lanes.srt) | [md](../../videos/studio/14c-both-lanes.md) |
| 14d: Setting the length and playing | [14d-length-and-play.mp4](https://github.com/bottobot/ResumeDash/releases/download/led-console-v1.0/studio-14d-length-and-play.mp4) | 1:12 | [srt](../../videos/studio/14d-length-and-play.srt) | [md](../../videos/studio/14d-length-and-play.md) |

## Steps

### 14a: A new show with two lanes
Starts on the factory desk, with Warm lamp loaded.
1. Tap **SHOWS**.
2. Tap **NEW**. A new card (`Show 5` on a desk with the four factory shows) appears, blue because it is loaded. It is empty, so the strip goes dark.
3. Tap **RENAME**.
4. Tap **clear**: the box empties in one tap.
5. Type `Sunset porch`.
6. Tap **DONE**. The card reads `Sunset porch`.
7. Tap **SEGMENTS**. The new show has one lane, `1  Main`, over all 300 LEDs. A lane is a stretch of the strip with its own light.
8. Tap **ADD**. No LEDs are free, so ADD splits Main, and says so: "no free LEDs: Main gave its second half". `2  Lane 2` gets the right half, LEDs 150 to 300, and is selected.
9. Tap **1  Main**. It keeps the left half: START 0, STOP LED 150.
10. Tap **NAME**.
11. Tap **clear**.
12. Type `Left`.
13. Tap **DONE**.
14. Tap **2  Lane 2**.
15. Tap **NAME**.
16. Tap **clear**.
17. Type `Right`.
18. Tap **DONE**. Left and Right: one lane per half. The list reads `1  Left`, `2  Right`.
19. Tap **SHOW**. The timeline has one row per lane. The strip is still dark: lanes only divide the strip, and blocks are what light it (video 14b).

### 14b: The first blocks
1. Tap **STOP**.
2. Tap the ruler (the time scale above the rows) at 0 s. The playhead, the amber line that marks the moment the strip shows, is at 0:00. While stopped, the strip still shows what is under the playhead, so every edit shows at once.
3. Tap the Left row at 0 s. A block (one effect for a stretch of time) appears, 0 to 10 s, Solid and selected; the block editor opens on the right. The left half of the strip lights. Its colour drifts, because a new Solid block starts at SPEED 128.
4. Drag **SPEED** to 0: the colour holds still. It is dim, too: on Solid, INTENSITY is brightness, and a new block starts at 128.
5. Drag **INTENSITY** to 255: full brightness.
6. Tap **COLOR**. The ring sets the FX colour, the one Solid shows.
7. Tap the red part of the ring: the left half glows red.
8. Tap the Left row at 10 s: a second block, 10 to 20 s.
9. Tap the ruler at 15 s, so the playhead is inside the new block, and it plays it.
10. Tap **EFFECT**.
11. Tap **Gradient**: the block blends its three colours along the lane.
12. Tap the **Sunset** palette: a palette is a ready-made set of colours.
13. Drag **FADE** to 2.0 s: the time the block takes to blend in from what played before.
14. Tap the ruler at 7 s.
15. Tap **PLAY**. Red until 10 s, then it melts into the sunset over 2 seconds.
16. Tap **STOP**.

Recap: tap a lane for a block; the editor sets its look.

### 14c: Filling both lanes
The show is stopped at 0:00.
1. Tap the Left row at 20 s: a third block, 20 to 30 s, labelled Gradient, because a new block gets the last effect picked.
2. Tap the ruler at 25 s.
3. Tap **Fire**: the left half burns, because Fire makes its own colours.
4. Drag **FADE** to 2.0 s.
5. Tap the Right row at 0 s: a block, 0 to 10 s, that plays Fire for now, the last effect picked.
6. Tap the ruler at 5 s.
7. Tap **Twinkle**: random LEDs flash and fade. In the videos an amber label appears over the strip from here on, showing that the console is dimming the strip to protect the power supply.
8. Tap **COLOR**.
9. Tap the blue part of the ring: the sparks turn blue, because Twinkle uses the FX colour.
10. Tap the ruler at 12 s. The right half is dark at 12 s, because the Twinkle block ends at 10 s.
11. Drag the block's right end (its handle) to 15 s. The block now runs 0 to 15 s, so the blue twinkles light the right half at 12 s too.
12. Tap the Right row at 15 s: a block, 15 to 25 s.
13. Tap the ruler at 20 s.
14. Tap **EFFECT**.
15. Tap **Rainbow**: a rainbow on the right, beside the fire.
16. Drag **FADE** to 2.0 s.
17. Tap the ruler at 27 s. After 25 s the Right lane has no block, so that half of the strip is dark.

Recap: each block has its own effect, colour, length and fade.

### 14d: Setting the length and playing
The show is stopped at 20 s. The blocks end at 30 s, but the show is 40 s long.
1. Tap **-5s** twice. The show is 30 s (the clock reads `/ 00:30.0`), and the timeline stretches to fit.
2. Tap **-5s** again: refused, with "a block ends after that". A show is never shorter than its last block.
3. Tap the ruler at 0 s.
4. Tap **PLAY**, and watch. Red on the left and blue twinkles on the right. In the videos an amber label appears over the strip, showing that the console is dimming it to protect the power supply. At 10 s the red melts into the sunset; at 15 s the twinkles fade into a rainbow; at 20 s the sunset turns to fire; at 25 s the rainbow fades and the right half goes dark; at 30 s the show loops to the start.

## Reference

| On screen | Where | What it does | Range, default |
|---|---|---|---|
| **NEW** | SHOWS page, bottom row | Makes and loads a blank show | 40 s, one lane over the whole strip, no blocks |
| **RENAME** | SHOWS page, bottom row | Names the picked show on the touch keyboard | 24 characters |
| **ADD** | SEGMENTS, under the lane list | A new lane over the longest run of free LEDs; with none free, the second half of the selected lane | 6 lanes at most; named `Lane N` |
| **NAME** | SEGMENTS, beside ADD and DEL | Names the selected lane | 24 characters |
| START / STOP LED | SEGMENTS | The selected lane's first LED and the LED after its last | START 0 to LED count − 1; STOP LED 1 to LED count |
| Lane row | SHOW page | Tap an empty part: a new block from there to the next block or 10 s, whichever is shorter, starting at the half second the tap is snapped down to. Tap a block: select it | a block is at least 1 s |
| Ruler | SHOW page, above the rows | Tap or drag: move the playhead (a hard cut, no fade) | 0 to the show length |
| PLAY / STOP | SHOW page, top left | Starts and pauses the show; a show always loops | |
| -5s / +5s | SHOW page, top right | Show length | 5 to 600 s, steps of 5; a new show is 40 s |
| Effect buttons | block editor, EFFECT tab | Solid, Gradient, Rainbow, Wave, Pulse, Chase, Twinkle, Comet, Fire, Plasma | a new block: the last effect picked (Solid at first) |
| SPEED / INTENSITY | EFFECT tab | What each does depends on the effect (Solid: colour drift / brightness) | 0 to 255; a new block 128 |
| Palette chips | EFFECT tab | Slots (the block's own three colours) or one of eleven named palettes | a new block: Slots |
| Colour ring, FX / BG / CS | block editor, COLOR tab | Sets the hue of the selected slot; FX is the colour Solid, Twinkle with the Slots palette, Chase and Comet show | a new block's FX: `#ff7a18` |
| FADE | block editor, bottom row | Seconds the block takes to blend in from what was showing before it | 0 to 5 s; a new block 0.5 s |
| Block's right end (handle) | SHOW page | Drag: change the block's length | at least 1 s, never over the next block |
| DONE | block editor, bottom right | Closes the editor | |

## Good to know
- **A new block's length** is 10 s, or up to the next block if that is sooner (`show.py`, `add_block`, `NEW_DUR`). Its start is the tapped time, taken to the tenth and then snapped **down** to the half second (`SNAP`; `show.py`, `snap_down`): a tap at 0.3 s starts the block at 0.0 s, a tap at 10.4 s at 10.0 s, and it never starts after the finger. A tap anywhere within a half second starts the block at the start of that half second.
- **A new block takes the last effect you chose** (`timeline.py`, `Timeline.release`, using `ui.last_effect`), not Solid every time. The last effect is remembered across restarts (`ui.py`, `_save`).
- **A new Solid block drifts in colour**: its SPEED starts at 128, and on Solid SPEED is a hue drift, so the colour travels round the wheel until you drag SPEED to 0. Its INTENSITY starts at 128; on Solid that is brightness, from a fifth at 0 to full at 255 (`mapping.py`, `effect_params`; `show.py`, `default_block`).
- **At SPEED 128 Gradient and Rainbow stand exactly still.** 128 is the middle of the slider, where the scroll is exactly zero. Wave, Pulse, Chase, Comet and Plasma are also exactly still at 128 (`mapping.py`, `effect_params`). Drag SPEED away from the middle to make them scroll (video 6).
- **Which effects use the palette.** Gradient uses the palette's colours (or the three slots with Slots). Rainbow, Wave, Pulse, Chase, Fire and Comet ignore the palette: Fire makes its own colours, and Chase and Comet use the FX colour (`mapping.py`, `effect_params`). Plasma uses the palette too: with Slots it has its own warm scheme, and with a named palette it takes that palette's colours (`effects/spatial_effects.py`). Twinkle uses the FX colour with Slots; with a named palette, each sparkle takes one of that palette's colours at random (`effects/index_effects.py`, `SparkleEffect`).
- **While stopped, edits are live**: the strip shows what is under the playhead (`engine.py`). Tapping the ruler is a hard cut, with no fade; fades play when the playhead crosses a block's edge.
- **ADD splits the selected lane** when every LED already belongs to a lane (`show.py`, `add_lane`). In a blank show that gives two halves at once.
- **A show can never be shorter than its last block:** "-5s" is refused with "a block ends after that" (`show.py`, `set_length`; `ui.py`, `_apply`).
- **Blocks on one lane never overlap**; a gap on a lane is dark (`show.py`, module rules).
- **The power limit.** On a 300-LED strip, with the supply set to 5.6 A in the videos, lighting both halves with fire, twinkles and rainbow at once can draw more than the supply allows, and the console then dims the whole strip evenly (`multi/driver/power_governor.py`, `PowerGovernor.govern_frame`). In the videos, a label over the LED STRIP band turns amber and shows how much the strip is dimmed. The band and the label are drawn only in the videos, not by Studio.
- **Everything is saved by itself** a moment after each finger lift (`host.py`, `maybe_persist`; video 15b).
- Parts 14b, 14c and 14d start from the state the part before ended in, so the four parts follow on from one another.
