# Studio 8: Colours

Every block has three colours of its own, in three slots called FX, BG and CS. You set them on the COLOR tab of the block editor (the drawer that opens on the right of the SHOW page when you tap a block): tap a slot, then set its colour with the hue ring and the square inside it, the R G B bars, KELVIN, or a recent-colour chip. Which slots show on the strip depends on the effect: Gradient (with the Slots palette) blends all three; Solid, Chase and Comet use only FX; Twinkle uses FX only with the Slots palette (a named palette gives it that palette's colours); and Rainbow, Wave, Pulse, Fire and Plasma use none.

## Videos

| Part | Video | Length | Captions | Script |
|---|---|---|---|---|
| 8a: Colour slots, ring and square | [08a-slots-ring-square.mp4](https://github.com/bottobot/ResumeDash/releases/download/led-console-v1.0/studio-08a-slots-ring-square.mp4) | 1:56 | [srt](../../videos/studio/08a-slots-ring-square.srt) | [md](../../videos/studio/08a-slots-ring-square.md) |
| 8b: R G B, KELVIN and recent colours | [08b-rgb-kelvin-recent.mp4](https://github.com/bottobot/ResumeDash/releases/download/led-console-v1.0/studio-08b-rgb-kelvin-recent.mp4) | 2:02 | [srt](../../videos/studio/08b-rgb-kelvin-recent.srt) | [md](../../videos/studio/08b-rgb-kelvin-recent.md) |

## Steps

Both parts start the same way: on the SHOW page tap the block (Warm lamp, one block over the whole strip), then tap **COLOR**, the right-hand tab at the top of the editor. The block plays Gradient at SPEED 128, where it stands still. Gradient with the Slots palette is the one effect that shows all three slots: FX at the start of the blend, BG in the middle, CS at the end.

The steps assume a 300-LED strip, master brightness 145 and a SUPPLY of 8000 mA, so the power limit does not dim the whole strip as one slot gets brighter. On a 300-LED strip at brightness 200 it can (see Good to know).

### 8a: Colour slots, ring and square
1. Tap the block.
2. Tap COLOR. The slots are FX, BG and CS; the outlined one is being edited. Gradient blends them: orange, dark brown, cream. The ring sets the hue; the square sets strength and brightness.
3. Drag round the ring to blue: the orange turns blue, and the rest stays.
4. Drag to the square's left edge: white. The left edge has no colour.
5. Drag round the ring to green: no change on the strip, because white has no hue to show.
6. Drag to the square's right edge: full green, because the ring's hue was kept. So set a white slot's hue first, then drag right for the colour.
7. Drag down the square: darker, with black at the bottom.
8. Drag back to the top: full brightness.
9. Tap BG.
10. Drag in the square to the top right: the dark brown becomes full orange, and the middle of the strip lights up. Find a colour by eye: drag, and watch the strip.
11. Tap EFFECT.
12. Tap Chase: Chase uses FX only, a green block on an unlit lane, with no orange. Solid and Comet use only FX too; Twinkle does on Slots.

Tap a slot: the ring sets its hue, and the square its strength and brightness.

### 8b: R G B, KELVIN and recent colours
1. Tap the block.
2. Tap COLOR.
3. Tap BG, the middle slot. R, G and B show its red, green and blue, 0 to 255.
4. Drag G to 255: BG turns green, and the middle of the strip with it. Use R G B to match a colour exactly.
5. Tap CS, the right slot. KELVIN gives a white by temperature, warm to cool.
6. Drag KELVIN to 2000: a candle white, deep orange.
7. Drag KELVIN to 6500: a cool white, almost pure. An ordinary warm bulb is about 2700.

Recent colours: each colour you set goes in at the left.

8. Tap FX, the left slot.
9. Tap the blue chip: FX turns blue, and the start of the blend with it. The chip moves to the front, so no colour is kept twice.
10. Drag R to 255: R adds red, and FX turns pink (`#ff88ff`). An eighth chip: the row is full.
11. Drag B to 0: B takes the blue out, and FX turns orange (`#ff8800`). A ninth colour: the oldest chip, `#ff2266` at the right end, has dropped off.

Under the chips, in amber, is the selected slot's colour as a hex code, to note down. It is a readout, not a button.

12. Tap EFFECT.
13. Tap Rainbow.
14. Tap COLOR.
15. Tap the green chip: FX turns green, but the strip does not change. Rainbow, Wave, Pulse, Fire and Plasma use no slot colour.

R G B for exact colours, KELVIN for whites, and chips to reuse.

## Reference

| Control | Where | What it does | Range |
|---|---|---|---|
| FX, BG, CS | Top right of the COLOR tab, three boxes filled with each slot's colour | Tap to choose which slot the controls edit; a white outline marks it | Three slots |
| Hue ring | Left half of the tab | Sets the hue only; keeps strength and brightness. A white circle marks the hue. A press inside 68 % of the radius acts as the square | The full colour wheel |
| Square | Inside the ring | Left to right: strength (saturation), white to full colour. Bottom to top: brightness, black to full. A white circle marks the point | 0 to 1 each way |
| R, G, B | Under the slots | One channel each; the number shows the value | 0 to 255 |
| KELVIN | Under B | Sets the slot to the white of a colour temperature | 2000 to 6500; starts at 2700 |
| Recent colours | Row of chips under KELVIN | Tap one to give the slot that colour | Up to eight; starts with four |
| Hex readout | Amber text at the foot of the tab | The selected slot's colour as a hex code. A readout, not a button | |

Which effects use which slot:

| Effect | FX | BG | CS |
|---|---|---|---|
| Solid | the lane's colour | - | - |
| Gradient (palette Slots) | first colour of the blend | second | third |
| Chase | the moving block (rest of the lane unlit) | - | - |
| Twinkle (Slots palette; a named palette replaces FX) | the twinkles | - | - |
| Comet | head and tail (rest unlit) | - | - |
| Rainbow, Wave, Pulse, Fire, Plasma | - | - | - |

A new block's colours are orange `#ff7a18`, a near-black brown `#120c08` and cream `#fff4e0`; Warm lamp's are `#ff9320`, `#1a1008` and `#fff1d6`. KELVIN gives, for example, 2000 `#ff890e`, 2700 `#ffa757`, 4000 `#ffcea6`, 6500 `#fffefa`. The recent row starts with `#ff7a18`, `#ffffff`, `#0088ff` and `#ff2266`.

## Good to know

- **Only Gradient shows BG and CS**, and only with the Slots palette (a named palette replaces all three). Chase and Comet run over an unlit lane, not over BG. Source: `effect_params` in `multi_console/programs/studio/mapping.py` reads only the first colour for every effect but Gradient; `stops_for` passes all three to Gradient.
- **A white, grey or black slot keeps its hue when you lift your finger.** When a drag on the ring, the square, R G B or KELVIN ends, `StudioUI.handle_event` in `ui.py` stores the slot's colour through `_set_slot_hex`, which reads the hue back with `_sync_hsv` (`ui.py`, lines 242–253). The picker's hue is kept for white, grey and black, and for black its saturation too. So you can turn the ring while the slot is white, and the square's right edge then brings that hue back. Set a white slot's hue first, then drag right for the colour.
- **How a colour gets into the recent row:** when you lift your finger after dragging the ring, the square, an R G B bar or KELVIN, the colour you ended on goes to the front (only that one, not the colours passed on the way). Tapping a chip also moves it to the front. Tapping a slot adds nothing. A colour already in the row moves rather than appearing twice. The row keeps eight; the oldest drops off the right end (`StudioUI._set_slot_hex` and `handle_event` in `ui.py`).
- **The row grows as soon as a colour is added.** A new colour gets its chip when your finger lifts, so every kept colour has a chip at once (`StudioUI._set_slot_hex`, `ui.py`, lines 270–271).
- **The ring changes nothing on white, grey or black.** These have no saturation, so while a slot is one of them, turning the ring leaves the strip as it is. The hue is kept, so drag the square right afterwards and the colour appears (`StudioUI._set_hsv` and `_sync_hsv` in `ui.py`, lines 274–287 and 242–253). A press in the square, or anywhere in the ring's middle, sets strength and brightness, not hue (`StudioUI._pick_wheel`).
- **KELVIN remembers its last setting** even after you pick a colour another way; its number does not follow the slot. KELVIN and the recent row belong to the desk, not the block, and are saved in the desk's settings (`StudioUI._save`). The slot colours belong to the block and are saved with the show.
- **Which slot is selected belongs to the desk**, not the block: select another block and the same slot stays selected.
- **Twinkle uses FX only with Slots.** With a named palette, Twinkle takes that palette's colours instead (`mapping.py`, lines 136–139). See [Studio 7](07-palettes.md).
- Colours set from the web remote do not go into the recent row (`control.py`).
