# Studio 7: The twelve palettes

A palette is a ready-made colour scheme a block can use instead of its own three colours, chosen with one tap. Every block has one; a new block starts on Slots, which means "the block's own colours". Only three of the ten effects use the palette, each in its own way: Gradient blends the palette's colours along the lane, Plasma blends them as its colour table (with Slots, it uses its own warm scheme), and Twinkle gives each twinkle one of them. The other seven ignore it.

## Videos

| Part | Video | Length | Captions | Script |
|---|---|---|---|---|
| 7a: The twelve palettes | [07a-palettes-on-gradient.mp4](https://github.com/bottobot/ResumeDash/releases/download/led-console-v1.0/studio-07a-palettes-on-gradient.mp4) | 1:53 | [srt](../../videos/studio/07a-palettes-on-gradient.srt) | [md](../../videos/studio/07a-palettes-on-gradient.md) |
| 7b: Which effects use the palette | [07b-palettes-and-effects.mp4](https://github.com/bottobot/ResumeDash/releases/download/led-console-v1.0/studio-07b-palettes-and-effects.mp4) | 1:31 | [srt](../../videos/studio/07b-palettes-and-effects.srt) | [md](../../videos/studio/07b-palettes-and-effects.md) |

## Steps

Both parts start the same way: on the SHOW page tap the block (Warm lamp, one block over the whole strip). The block editor opens on the right, on its EFFECT tab; the twelve palette chips are under SPEED and INTENSITY, and the lit chip is the block's palette.

The steps assume a 300-LED strip, master brightness 145 and a SUPPLY of 8000 mA, so the power limit does not dim one palette more than another. On a 300-LED strip at brightness 200 it does (see Good to know).

### 7a: The twelve palettes
(The block plays Gradient at SPEED 128, where it stands still.)
1. Tap the block. The block editor opens. The lit chip is the block's palette. Slots is lit at first: the block's own colours, orange, dark brown and cream. The colours run in order, from the start of the lane to its end.
2. Tap Rainbow: red, orange, yellow, green, blue, purple.
3. Tap Party: pink, orange, yellow, aqua, blue, violet.
4. Tap Ocean: navy, blue, bright cyan, pale aqua.
5. Tap Forest: near black, dark green, leaf green, pale lime.
6. Tap Heat: near black, dark red, red orange, amber.
7. Tap Aurora: deep indigo, green, sky blue, violet.
8. Tap Lava: near black, dark red brown, orange red, peach.
9. Tap Ice: near black, steel blue, pale ice blue, white.
10. Tap Magenta: dark plum, deep pink, hot pink, pale pink.
11. Tap Sunset: deep purple, red orange, amber, pale yellow.
12. Tap Cloud: dark blue grey, grey blue, pale grey, warm white.
13. Tap Slots: back to the block's own three colours.

One tap on a chip recolours the whole block. Use a palette for a finished scheme, and Slots for colours of your own ([Studio 8](08-colours.md)).

### 7b: Which effects use the palette
(The block plays Plasma at SPEED 40 and INTENSITY 255. Its FX colour is Warm lamp's orange, #ff9320.)
1. Tap the block. The block editor opens. On Slots, Plasma has a warm scheme of its own: purple, orange, cream.
2. Tap Forest: the patches take its greens.
3. Tap Ice: steel blue, pale ice blue and white. Use Plasma with Ice or Ocean for calm, watery light.
4. Tap Twinkle: on Ice, each twinkle takes one of its colours.
5. Tap Slots: on Slots, every twinkle is the FX colour, the block's first.
6. Tap Forest: every twinkle is one of its greens. Use a palette on Twinkle for mixed fairy lights, and Slots for one colour.
7. Tap Fire: Forest is still lit, but Fire keeps its flame colours.
8. Tap Ice: no change, because Fire ignores the palette. Solid, Rainbow, Wave, Pulse, Chase and Comet ignore it too.
9. Tap Plasma: Plasma is back in Ice. The palette stays with the block.

Gradient and Plasma blend a palette; Twinkle picks colours from it.

## Reference

The twelve chips sit in two rows of six under INTENSITY, in this order. Tap one to make it the block's palette; it lights up.

| Chip | Colours, in order (as Gradient lays them out) |
|---|---|
| Slots | The block's own FX, BG and CS colours (the default) |
| Rainbow | red, orange, yellow, green, blue, purple (`#ff0000 #ff8800 #ffff00 #00cc44 #0088ff #8800ff`) |
| Party | pink, orange, yellow, aqua, blue, violet (`#ff0066 #ff8800 #ffe600 #00e5a8 #2266ff #c000ff`) |
| Ocean | navy, blue, bright cyan, pale aqua (`#001f3f #0072b2 #3ad6e8 #a5f3e0`) |
| Forest | near black, dark green, leaf green, pale lime (`#04140a #1d4d1d #7ab85e #d4e88a`) |
| Heat | near black, dark red, red orange, amber (`#1a0000 #7a0000 #e63600 #ffae42`) |
| Aurora | deep indigo, green, sky blue, violet (`#0a0033 #1e8a4d #4cc9f0 #b14aed`) |
| Lava | near black, dark red brown, orange red, peach (`#140000 #8a2200 #ff4a18 #ffd0a0`) |
| Ice | near black, steel blue, pale ice blue, white (`#041018 #1a6a8a #b8e4f0 #ffffff`) |
| Magenta | dark plum, deep pink, hot pink, pale pink (`#1a0018 #a01860 #ff4ac8 #ffd0f0`) |
| Sunset | deep purple, red orange, amber, pale yellow (`#1a0033 #ff4d2e #ffb347 #ffe27a`) |
| Cloud | dark blue grey, grey blue, pale grey, warm white (`#0c1220 #6a7894 #c9d4e4 #fff8ee`) |

What each effect does with the palette:

| Effect | Uses the palette? | How |
|---|---|---|
| Gradient | Yes | Blends the palette's colours in order, evenly spaced along the lane, from the first to the last. At SPEED 128 it stands still, with no edge; while it scrolls, the last colour meets the first at a sharp edge. With Slots: FX, BG, CS |
| Plasma | Yes | With Slots, its own warm scheme (dark purple, orange, cream). With any other palette, that palette's colours, blended evenly from the first to the last as Plasma's colour table. The block's own colours are never used |
| Twinkle | Yes | With Slots, each twinkle is the FX colour. With any other palette, each new twinkle takes one of that palette's colours at random, leaving out stops with every channel under 0.15: Ice twinkles in steel blue, pale ice blue and white; Forest in its three greens. All eleven palettes differ |
| Solid, Rainbow, Wave, Pulse, Chase, Comet, Fire | No | Ignore it |

## Good to know

- **The palette belongs to the block** and stays when you change effect. A palette chosen while the block plays Fire has no effect until the block is switched to Gradient, Plasma or Twinkle. It is saved with the show (`palette` in the block, `show.py`).
- **A palette replaces all three slot colours on Gradient.** `stops_for` in `multi_console/programs/studio/mapping.py` hands Gradient the palette's colours, or the three slots only when the chip is Slots.
- **Plasma's colours.** `effect_params` (the plasma branch) in `mapping.py` picks Plasma's colours. With Slots, Plasma uses its own warm scheme, `PlasmaEffect.PALETTES` in `effects/spatial_effects.py`, which is used only with Slots. With a named palette, the palette reaches Plasma as `palette_stops`, and Plasma blends that palette's colours evenly from the first to the last. So Forest on Plasma is green, not warm.
- **Twinkle's colours.** `effect_params` passes a named palette's colours to Twinkle as `palette_stops`, and `SparkleEffect.compute` in `effects/index_effects.py` (lines 238–255) gives each new twinkle one of them at random, leaving out stops with every channel under 0.15. The FX colour is used only with Slots.
- **The palette dims by different amounts at brightness 200.** On a 300-LED strip with a 5.6 A supply, the power limit holds Gradient's palettes at different levels: Cloud to about 60 %, Ice 65 %, Party 69 %, and Forest, Heat and Lava not at all. Source: `multi/driver/power_governor.py`, `govern_frame`.
- **A palette's colours are fixed.** There is no way to make your own palette on the desk. To blend your own three colours, use Slots and set FX, BG and CS ([Studio 8](08-colours.md)).
- The palette list and colours are `PALETTES` in `mapping.py`.
