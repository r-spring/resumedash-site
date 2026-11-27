# Engine Bay 5: Colour: the sockets, the hue wheel and SPECTRUM

The light blends between two colours chosen with the two rows of sockets: NEAR (top row) and FAR (bottom row). Once along the strip, the blend jumps straight from FAR back to NEAR: a sharp edge. The hue wheel turns both colours round the colour circle together. SPECTRUM, the fourth switch, replaces the two colours with a rainbow.

## Videos

| Part | Video | Length | Captions | Script |
|---|---|---|---|---|
| 5a: The colour sockets | [05a-colour-sockets.mp4](https://github.com/bottobot/ResumeDash/releases/download/led-console-v1.0/engine_bay-05a-colour-sockets.mp4) | 1:12 | [srt](../../videos/engine_bay/05a-colour-sockets.srt) | [md](../../videos/engine_bay/05a-colour-sockets.md) |
| 5b: The hue wheel and SPECTRUM | [05b-hue-wheel-spectrum.mp4](https://github.com/bottobot/ResumeDash/releases/download/led-console-v1.0/engine_bay-05b-hue-wheel-spectrum.mp4) | 2:01 | [srt](../../videos/engine_bay/05b-hue-wheel-spectrum.srt) | [md](../../videos/engine_bay/05b-hue-wheel-spectrum.md) |

## Steps

### 5a: The colour sockets
1. Two rows of sockets pick the strip's two colours, NEAR (top row) and FAR (bottom row). MOTION is held here, so the strip stands still. From this edge, violet (NEAR) blends into blue (FAR). Where FAR ends, NEAR starts again: a sharp edge. The amber label means the console is dimming the strip to protect the power supply.
2. Tap PATCH: a lit ring marks each socket in use.
3. Tap the yellow socket (fourth in the top row): its ring lights yellow, and the strip blends yellow into blue. Each swatch is a socket's colour.
4. Tap the lavender FAR swatch: yellow into lavender now, and its socket lights.
5. Tap PANEL.
6. Push the stick left and hold: the bright patch moves one way; the colours and their edge move the other way.
7. Tap the MOTION switch: running, the colours flow against the bright patch.

Recap: NEAR and FAR set the two colours; the blend spans the strip once. Six colours sit in each row: pick two that sit well together.

### 5b: The hue wheel and SPECTRUM
1. The wheel turns every colour on the strip round the colour circle. At the start: violet into blue.
2. Turn the wheel a quarter turn clockwise: both colours turn a quarter round, to orange into pink.
3. Tap the middle of the wheel four times: each tap turns it 15 degrees. Four taps give new colours: lime into red.
4. Press the wheel and hold: a long press is not a tap, so nothing turns.
5. Spin the wheel fast and let go: it coasts on, then slows to a stop, and the colours turn with it. Past 180 the readout goes on from -180: the same circle.
6. Spin it again, then touch it while it turns: a finger on a coasting wheel stops it dead.
7. Tap the SPECTRUM switch: a rainbow runs along the strip. The amber label means the console is dimming the strip to protect the power supply. With no dark gaps the strip draws more, so it is dimmed more.
8. Hold the WIDTH knob: more WIDTH packs in more rainbows, three now.
9. Tap MOTION: held, the rainbow stands still.
10. Turn the wheel a quarter turn: the wheel slides the rainbow along the strip.
11. Tap the yellow NEAR swatch: nothing changes, because the sockets wait while SPECTRUM is on.
12. Tap the Spectrum button: two colours again. The yellow socket, turned to cyan by the wheel, blends into rose. WIDTH stays at the top, so the bright patch is long.
13. Tap MOTION to turn it back on: the wheel turns every colour, and SPECTRUM swaps them for a rainbow.

Recap: use SPECTRUM for a party; switch it off to get your colours back.

## Reference
| Control | Where | What it does | Range | Default |
|---|---|---|---|---|
| NEAR sockets | Top row of sockets, right of the stick; NEAR PIGMENT on the rail | The first colour: violet `#c45cff`, blue `#3aa0ff`, aqua `#3dffe0`, yellow `#ffe14a`, orange `#ff7a3c`, pink `#ff5ea8` | six | violet |
| FAR sockets | Bottom row; FAR PIGMENT on the rail | The second colour: cream `#fff6ee`, green `#7dff5a`, red `#ff4d4d`, lavender `#b388ff`, sky blue `#8fd4ff`, peach `#ffb067` | six | sky blue |
| Hue wheel | Top of the photo, right of centre | Turns both colours (or the rainbow) round the colour circle. Drag round; tap +15 degrees; fling to coast | -180 to 180 degrees | 18 |
| SPECTRUM | Fourth switch; "Spectrum" on the rail | Gradient (the two colours) or Rainbow | | Gradient |

## Good to know
- The chosen socket's ring lights in its colour (a short flash, then steady); on the rail the chosen swatch has a dot (`theme.py` `_reconcile`, `_dashboard`).
- The wheel starts at 18 degrees, not 0, so every colour on the strip is turned 18 degrees from its socket's colour: yellow leans green, red leans orange (`effect.py` `PARAMS`; `theme.py` `_set_wheel` = 18 + wheel turn). Turn the wheel to 0 degrees for the sockets' own colours.
- The wheel readout runs from -180 to 180 degrees; past 180 it goes on from -180 (`theme.py` `wrap`, `_set_wheel`).
- The blend is worked out between the two colours after the hue turn, in red-green-blue, so the middle of a blend of opposite colours goes pale (`effect.py` `compute`).
- The blend scrolls against the bright patch. Both use the same running position with opposite signs: the colour at LED u is `(u + travel) % 1` along the NEAR-to-FAR blend, and the patch is centred at `u = travel`. As the patch runs forward, the colours and the hard edge from FAR back to NEAR run backward (`effect.py` `compute`).
- The jump from FAR back to NEAR is the `% 1.0` in that formula, so the edge is sharp (`effect.py` `compute`).
- A tap on the wheel only counts if the finger is still and lifts within 0.25 s. A drag only turns the wheel while the finger is more than 8 photo pixels from its centre. A fling coasts when the wheel was turning faster than 20 degrees a second at release (`theme.py` `_release`, `_move`).
- In SPECTRUM, WIDTH sets how many rainbows fit on the strip (0.4 + 2.6 x WIDTH: 1.4 at the default, 3 at the top) and SATURATION still applies; the two sockets and the bright patch are not used (`effect.py` `compute`).
