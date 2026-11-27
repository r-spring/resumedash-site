# Studio 11: Shaping a lane

## Videos

| Part | Video | Length | Captions | Script |
|---|---|---|---|---|
| 11a START and STOP LED | [11a-start-and-stop.mp4](https://github.com/bottobot/ResumeDash/releases/download/led-console-v1.0/studio-11a-start-and-stop.mp4) | 2:04 | [srt](../../videos/studio/11a-start-and-stop.srt) | [md](../../videos/studio/11a-start-and-stop.md) |
| 11b OFFSET, GROUP and SPACE | [11b-offset-group-space.mp4](https://github.com/bottobot/ResumeDash/releases/download/led-console-v1.0/studio-11b-offset-group-space.mp4) | 1:40 | [srt](../../videos/studio/11b-offset-group-space.srt) | [md](../../videos/studio/11b-offset-group-space.md) |
| 11c SEG BRI, REV and MIRROR | [11c-brightness-rev-mirror.mp4](https://github.com/bottobot/ResumeDash/releases/download/led-console-v1.0/studio-11c-brightness-rev-mirror.mp4) | 1:43 | [srt](../../videos/studio/11c-brightness-rev-mirror.srt) | [md](../../videos/studio/11c-brightness-rev-mirror.md) |

A lane (segment) is one stretch of the strip. The controls on the right of the SEGMENTS page decide where that stretch is and how a block's effect is laid along it: which LEDs it owns (START, STOP LED), where the pattern begins (OFFSET), how many LEDs share each pixel of the effect (GROUP), dark gaps between them (SPACE), the lane's own brightness (SEG BRI), its direction (REV) and a folded copy (MIRROR). They work like the segment settings of WLED. They change only the lane selected in the list on the left, and apply to every block on that lane. Every slider works the same way: tap anywhere on it, or press and drag along it; the value jumps to the finger, and the number at its right end shows it.

## Steps

### 11a START and STOP LED
The video uses one lane, Main, over all 300 LEDs, playing a still rainbow gradient: red at the lane's first LED, violet at its last. In the videos an amber POWER LIMIT label shows at the start: the console dims the strip to protect the supply.

1. Drag **START** to 100. LEDs 0 to 99 belong to no lane any more and go dark. The whole gradient squeezes into LEDs 100 to 299: an effect always stretches to fit its lane. In the videos the amber label goes, because fewer LEDs are lit and so less power is drawn.
2. Drag **STOP LED** to 200. STOP LED is the LED *after* the lane's last one: the lane is now LEDs 100 to 199.
3. Drag **START** to 250. START pushes STOP LED along, to 251.
4. Drag **START** to the right end: 299 to 300, a lane of just the last LED.
5. Tap **ADD**. Lane 2 takes every free LED: 0 to 298 (STOP LED 299).
6. Tap **1  Main**.
7. Tap **ADD**. Refused: "no free LEDs to split". Every LED has a lane, and the selected lane is one LED, which cannot be halved. Lane 2 stays. It has no blocks, so it lights nothing.
8. Drag **STOP LED** to the left end: it stops at 1 and pushes START down to 0, the first light.
9. Drag **START** to 60. START pushes STOP LED along, to 61.
10. Tap **STOP LED** at 240. A tap jumps straight there: 240. Main lights LEDs 60 to 239, dark either side. Use this to fit a lane to a shelf or a doorway.
11. Tap **SHOW**. The lane's row reads `60–240` (START to STOP LED).

START is where a lane begins; STOP LED is one past its end.

### 11b OFFSET, GROUP and SPACE
The video uses Main on LEDs 60 to 239 (180 LEDs), playing a still rainbow gradient, red at its first LED and violet at its last.

1. Drag **OFFSET** to 90. The pattern slides 90 LEDs towards the STOP LED end, and what passes the end comes back in at START. Red now starts mid-lane, at LED 150. The rest of the gradient fills the lane's first LEDs, so violet sits at LED 149, just before the red.
2. Drag **OFFSET** to the right end, 179 (one less than the lane's length): one LED short of a full turn, so red sits on the lane's last LED (LED 239) and the rest starts again at LED 60. Use OFFSET to put a colour where you want it, like a corner.
3. Drag **OFFSET** back to 0.
4. Drag **GROUP** to 20. Every 20 LEDs in a row share one pixel of the effect, so the 180-LED lane gives the effect 9 pixels: the gradient becomes 9 bands.
5. Drag **GROUP** to 5: 36 bands of 5 LEDs. Use GROUP for bold blocks of colour that read across a room.
6. Drag **SPACE** to 5: after each group of 5 lit LEDs, 5 are left dark, all along the lane.
7. Drag **SPACE** to the right end, 20: 5 lit, 20 dark. The effect gets fewer pixels, so the colours step further apart. Use SPACE for a dotted look.
8. Drag **SPACE** to 0.
9. Drag **GROUP** to the left end, 1: GROUP 1, SPACE 0, so every LED is its own pixel again: a smooth gradient.

Recap: OFFSET slides the pattern, GROUP widens it, SPACE adds gaps.

### 11c SEG BRI, REV and MIRROR
The video uses three lanes: Main on LEDs 60 to 239 plays a still rainbow gradient until 44 s, then a white comet; Left (LEDs 0 to 59) and Right (LEDs 240 to 299) play solid blue. The master brightness is set to 140 beforehand (the default is 200), so that only Main's brightness changes what the comparison shows: a change to the master brightness would also change Left and Right.

1. Drag **SEG BRI** to 64: only Main dims. Left and Right stay as they were.
2. Drag **SEG BRI** to 0. Main is black, but still on, so it still covers any lane below it (video 12a).
3. Drag **SEG BRI** back to 255. Use it to dim one area, like the lane by the bed.
4. Tap **REV** (it turns blue). The gradient is flipped: violet first, red last.
5. Tap **REV** again, to turn it off. The show moves on to a comet, which runs left to right, from START to STOP LED.
6. Tap **REV**. Now the comet runs right to left. Use REV when a strip is mounted backwards.
7. Tap **REV** to turn it off.
8. Tap **MIRROR** (it turns blue). The lane is folded at its middle: the effect is drawn over the first half and mirrored over the second, so two comets run in and meet in the middle.
9. Tap **REV** too. Each half is reversed, so the comets leave the middle and run out to both ends.
10. Tap **REV** to turn it off. The show loops back to the gradient, with MIRROR still on. MIRROR alone puts red at both ends and violet in the middle.
11. Tap **REV**. With MIRROR and REV on, red is in the middle and violet is at both ends. Use MIRROR for light that spreads from a shelf's middle.

Recap: SEG BRI dims one lane, REV flips it, MIRROR folds it.

## Reference

All of these act on the lane selected in the list. The ALL lane (video 12b) has none of them: it is always the whole strip, unreversed, at full SEG BRI.

| On screen | What it does | Range | Default (new lane) |
|---|---|---|---|
| START | The lane's first LED. If it reaches STOP LED, STOP LED moves to START + 1. | 0 to LED count − 1 | 0, or the start of the free run / half ADD gave it |
| STOP LED | The LED after the lane's last one (the lane is START to STOP LED − 1). If it comes down to START, START moves to STOP LED − 1. | 1 to LED count | LED count, or as above |
| OFFSET | Slides the pattern that many LEDs towards the STOP LED end, wrapping round to START. | 0 to lane length − 1 | 0 |
| GROUP | How many LEDs in a row share one pixel of the effect. | 1 to 20 | 1 |
| SPACE | How many LEDs are left dark after each group. | 0 to 20 | 0 |
| SEG BRI | The lane's brightness, multiplied with the effect (and then with the master brightness at the top). | 0 to 255 | 255 |
| REV | Runs the effect from the STOP LED end to the START end. Blue when on. | on / off | off |
| MIRROR | Fits the effect into the first half of the lane and draws its mirror image over the second half. Blue when on. | on / off | off |

## Good to know
- **The lane owns every LED from START to STOP LED − 1.** While it has a block under the playhead it clears that whole range first, so SPACE's dark gaps and a SEG BRI of 0 are dark even over another lane (`engine.py`, `compute`: "the lane owns its range; spacing leaves holes").
- **The effect is fitted to the lane after GROUP, SPACE and MIRROR.** The block's effect is built for the number of pixels left, `vlen` (`mapping.py`, `segment_map`), so a gradient always runs end to end and fewer pixels means coarser steps. With GROUP g and SPACE s the effect has (half the lane with MIRROR, else the lane) ÷ (g + s) pixels, rounded up: 180 ÷ 20 = 9, 180 ÷ 25 → 8.
- **Order of operations** (`mapping.py`, `segment_map`): MIRROR halves the lane (rounding up), GROUP and SPACE are laid over that half, REV flips the pixel order, then OFFSET rotates the result along the whole lane. With MIRROR alone the first half reads the effect from its first pixel, so the red at the start of the lane is at both ends; REV reverses the pixel order, which moves the red to the middle.
- **OFFSET is a rotation inside the lane.** Pixels never leave the lane. The readout shows the stored offset modulo the lane's length, so shortening the lane changes both the range and what the readout says (`mapping.py`, `segment_map`; `ui.py`, `_draw_segments`, `_geom`).
- **START and STOP LED push each other;** neither can cross the other (`ui.py`, `_geom`).
- **Slider ranges are narrower than the show file allows.** A show file may hold GROUP and SPACE up to 50, and an OFFSET of up to 100000 in either direction; the sliders set 1 to 20, 0 to 20 and 0 to length − 1 (`ui.py`, `_geom`; `show.py`, `clean_lane`).
- **SEG BRI 0 is not the same as switching the lane off** (the square in the lane list, video 10a): an off lane paints nothing, a lane at SEG BRI 0 paints black (`engine.py`, `_refresh`, `compute`).
- **The two ends of a slider:** a finger at or past the right end gives the top value (299 for START on a 300-LED strip, 300 for STOP LED, 255 for SEG BRI). Values are whole numbers, cut down, so the very top needs the finger right at the end (`ui.py`, `_slider_value`).
- **The power limit:** dimming one lane with SEG BRI lowers the current drawn, so if the console was limiting the whole strip, the other lanes get brighter as the limit relaxes. 11c sets the master brightness lower beforehand to keep its comparison fair (`multi/driver/power_governor.py`, `PowerGovernor.govern_frame`).
- **Saving:** each change is saved by itself a moment after the finger lifts (`ui.py`, `edited`).
