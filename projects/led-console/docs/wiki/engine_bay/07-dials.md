# Engine Bay 7: The two dials

Video: [07-dials.mp4](https://github.com/bottobot/ResumeDash/releases/download/led-console-v1.0/engine_bay-07-dials.mp4) (1:25) · [captions](../../videos/engine_bay/07-dials.srt) · [script](../../videos/engine_bay/07-dials.md)

Two gauges on the photo are dials you can set. OPACITY (the round gauge left of the stick) is a second dimmer that leaves the THRUST lever and MAINS alone. HUE DRIFT (the small gauge right of the stick, above the knobs, with the pink needle) makes the colours wander slowly round the colour circle on their own. Drag a needle round its dial, or tap the dial to step it.

## Steps
1. Drag the OPACITY needle to the start, and on past it. At 0 % the strip is dark. Past the end, the needle stays on its stop. The left column says why: "Layer muted."
2. Tap the dial: each tap adds 15 %.
3. Drag the needle round to 100 %: full again. The amber label means the console is dimming the strip to protect the power supply.
4. Tap the dial: from the top, a tap drops it to 35 %.
5. Drag the needle back to 100 %. OPACITY fades the light without losing the lever's setting. With HUE DRIFT at 0, the colours stay violet into blue.
6. Drag the HUE DRIFT needle round to the top: at 100 % the colours wander round the circle, once every 9 seconds.
7. Tap the dial: from the top, a tap stops it (0 %). The colours stay where they drifted to.

Recap: OPACITY dims the light; HUE DRIFT makes its colours wander. A little HUE DRIFT keeps a show slowly changing on its own.

## Reference
| Dial | Where | What it does | Tap | Range | Default |
|---|---|---|---|---|---|
| OPACITY | Round gauge left of the stick | Scales the whole light; at 0 the light is skipped | +15 %; above 92 % back to 35 % | 0 to 100 % | 100 % |
| HUE DRIFT | Small gauge right of the stick, above the knobs (pink needle) | Colours turn round the circle at 0.11 x drift turns a second (one turn in 9 s at 100 %, about a minute at 15 %) | +15 %; above 90 % back to 0 % | 0 to 100 % | 0 % |

## Good to know
- A drag only moves the needle once the finger has moved 6 px; the needle then points where the finger is. Outside the dial's sweep the needle rests at the end it came from (`theme.py` `_gauge_from_point`, `_move`). The needle swings on a spring and settles in about 0.3 s.
- OPACITY at 0 skips the effect completely (`frame.py` `compute`), so MAINS can be on, the lever up and the strip still dark.
- HUE DRIFT turns the colours without moving the wheel or its readout. The drift's position is not saved, so after a restart the colours start from the wheel's hue again (`effect.py` `_hue_phase`).
- Setting HUE DRIFT to 0 leaves the colours where they drifted to. They do not return until a restart or a new LED COUNT (`effect.py` `compute`: `_hue_phase` only advances; `host.py` `_resize`).
