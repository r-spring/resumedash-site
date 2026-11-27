# Drawn Light 10: Segments

| Part | Video | Length |
|---|---|---|
| 10a Select, split, remove | [10a-segments.mp4](https://github.com/bottobot/ResumeDash/releases/download/led-console-v1.0/drawn_light-10a-segments.mp4) · [captions](../../videos/drawn_light/10a-segments.srt) · [script](../../videos/drawn_light/10a-segments.md) | 1:29 |
| 10b START, STOP and free LEDs | [10b-start-stop.mp4](https://github.com/bottobot/ResumeDash/releases/download/led-console-v1.0/drawn_light-10b-start-stop.mp4) · [captions](../../videos/drawn_light/10b-start-stop.srt) · [script](../../videos/drawn_light/10b-start-stop.md) | 1:50 |

A segment is a stretch of the strip with its own drawing, mode and DRAW settings. Segments sit back to back from LED 0; LEDs after the last one are free and stay dark. Use segments to give each part of a room its own kind of light.

## Steps

### 10a Select, split, remove
(The first start shows three segments: LEDs 0 to 187 in Loop, 188 to 376 in Ripples, 377 to 564 in Path. To follow these steps, the MIX effect is off.)
1. Tap STRIP. The bar is the strip, cut into segments. The amber block is the selected segment. The thin line above it shows the strip live.
2. Tap block 2: segment 2 is selected. The canvas shows its drawing, and its mode, RIPPLES, lights on the rail.
3. Tap + SPLIT: segment 2 splits in half. The new half, segment 3, starts in Ripples with one source.
4. Tap − REMOVE. The first tap only asks: the button reads `Confirm`, and the message says `Tap Confirm to remove segment 3 and its drawing. Its LEDs join segment 2.`
5. Tap CONFIRM. Removed: its LEDs join segment 2, and its drawing is gone.
6. Tap + SPLIT six times. The sixth is refused, with `Eight segments is the limit. Remove one first.`, and the label reads `8 / 8`.
7. Tap REMOVE and CONFIRM six times: two segments are left.
8. Tap block 1.
9. Tap − REMOVE. Segment 1 asks too, with `Tap Confirm to remove segment 1 and its drawing. Its LEDs join the next segment.`
10. Tap CONFIRM. The remaining segment, the former Path segment, takes the whole strip, with its own drawing and mode.
11. Tap − REMOVE: refused at once, with `One segment always remains.` No confirm is asked.

Recap: tap a block to select it; SPLIT adds, REMOVE asks, then removes. Use segments to give each part of a room its own kind of light.

### 10b START, STOP and free LEDs
(The colour under the drawings is the MIX effect, which lights every segment. Free LEDs stay dark.)
1. Tap STRIP.
2. Tap block 3: segment 3 runs from LED 377 to 564, the last. STOP is the first LED after the segment, so 565 means to the end.
3. Press and hold STOP −. Held, it repeats, then speeds up. The 109 LEDs after STOP are free: in no segment, so dark. On the canvas they show as dashes.
4. Tap STOP + ten times. STOP + takes free LEDs back.
5. Tap + ADD 99 FREE: a new segment 4 on the free LEDs, starting with one ripple.
6. On segment 4, press and hold START −. START − takes LEDs from segment 3.
7. Drag the line between blocks 1 and 2. Segment 1 now ends at LED 99, and segment 2 starts at 100.
8. Tap block 1: segment 1 always starts at LED 0, so its START keys are dimmed.
9. On segment 1, press and hold STOP +. Segment 1 grows until segment 2 has only one LED. There STOP + dims: every segment keeps at least one LED.

Recap: START and STOP move a segment's ends; LEDs past the last are free and dark. Use free LEDs to keep the end of a strip dark, behind furniture say.

## Reference

| Control | What it does | Limits |
|---|---|---|
| SEGMENTS `n / 8` bar | Tap a block: select it. Press within 18 px (`BAR_GRAB_PX`) of a boundary and drag: move it. The end of the last segment can be dragged too, freeing or taking back LEDs (`ui.py` `_bar_press`; `engine.py` `set_boundary`, `b == len`) | Every segment keeps at least one LED (`set_boundary`) |
| Live strip line | The strip's colours now, one column per bar pixel; free LEDs dark | |
| + Add N free | A new segment on the free LEDs at the end | Up to 8 segments (`MAX_SEGMENTS`) |
| + Split (no free LEDs) | Splits the selected segment in half; the new half is selected | Not a one-LED segment |
| − Remove | Selected segment's LEDs join the one before it (the next one, for segment 1); its drawing is deleted. The first tap relabels it `Confirm`; a second tap within 3 s removes it | One segment always remains. There is no undo |
| START − + | Moves the selected segment's first LED (and the previous segment's end) | Not for segment 1 |
| STOP − + | Moves its end (and the next segment's start); on the last segment, frees or takes back end LEDs. STOP is one past the last LED: STOP 565 is LED 564 (`ui.py` `_layout_strip`: `LEDs {start}–{stop - 1}`) | |
| `LEDs a–b · n LEDs` | The selected segment's LEDs | |

## Good to know
- Selecting is done on the bar only; the badges on the canvas are labels, and a touch on the canvas draws (`ui.py` `_hit`).
- A new segment starts in Ripples, with one source at the average canvas position of its LEDs (`engine.py` `add_segment`), and a colour picked by how many segments there are.
- Remove needs a second tap within 3 s. Any other press, or 3 s passing, calls it off. There is still no undo (`ui.py` `_fire` 'remove', `_confirmed`).
- Every segment keeps at least one LED: STOP + dims instead of growing a segment to nothing (`set_boundary`; `_layout_strip` `en`).
- Stepper repeat: 0.4 s delay, then every 0.08 s; after 1 s, five LEDs every 0.05 s (`ui.py` `HOLD_*`, `tick`).
- Toasts show for 2.4 s at the top left of the canvas (`TOAST_S`).
