# Engine Bay 3: Brightness: THRUST, MAINS and LIMITER

Three controls decide how bright the strip is. The THRUST lever sets the level you ask for. MAINS, the first switch, turns the strip off and on without moving the lever. LIMITER, the third switch, caps everything at 35 % of what the lever asks. The left column shows the lever's setting as "% requested" and the level the console asks for as "Master level". The power supply limit (video 2b) can send the strip less still, and the amber label says by how much.

## Videos

| Part | Video | Length | Captions | Script |
|---|---|---|---|---|
| 3a: The THRUST lever | [03a-thrust.mp4](https://github.com/bottobot/ResumeDash/releases/download/led-console-v1.0/engine_bay-03a-thrust.mp4) | 1:23 | [srt](../../videos/engine_bay/03a-thrust.srt) | [md](../../videos/engine_bay/03a-thrust.md) |
| 3b: MAINS and LIMITER | [03b-mains-limiter.mp4](https://github.com/bottobot/ResumeDash/releases/download/led-console-v1.0/engine_bay-03b-mains-limiter.mp4) | 1:52 | [srt](../../videos/engine_bay/03b-mains-limiter.srt) | [md](../../videos/engine_bay/03b-mains-limiter.md) |

## Steps

### 3a: The THRUST lever
1. Drag the lever down: the strip dims to a fifth. Master level is what the console asks for, before the power limit.
2. Tap the top of the lever three times: each tap is one step brighter, 33 % now.
3. Tap the bottom of the lever three times: each tap down is one step dimmer, back to 20 %.
4. Drag the lever to the top: 100 % is asked for. The strip is brighter, but held to about half. The amber label means the supply cannot give more, so the console holds it back.
5. Drag the lever to the bottom: the strip goes dark, and the MAINS switch flips off by itself.
6. Tap MAINS: it stays off, because thrust is at zero. Raise it first.
7. Drag the lever back up: nothing lights, because the lever cannot turn MAINS back on.
8. Tap MAINS: the light is back, at the lever's level.

Recap: the lever sets brightness; at the bottom it turns MAINS off. To turn the strip off, use MAINS.

### 3b: MAINS and LIMITER
1. Tap the MAINS switch: the strip goes dark at once, and the switch lever points down. Its button says Off. The left column says what to do next.
2. Drag the lever up a little: 75 % is asked for, but nothing lights while MAINS is off.
3. Tap MAINS: on, at the new level. The amber label means the console is dimming the strip to protect the power supply.
4. Slide the switch down: sliding it down turns it off.
5. Slide it down again: it is already off, and nothing changes.
6. Slide it up: sliding it up turns it on.
7. Tap MAINS on the rail: the same switch, off again.
8. Tap it again: back on at the same level. MAINS leaves the lever where it is.
9. Tap the LIMITER switch: Master level drops from 75 % to 26 %, which is 35 % of what the lever asks. Its button reads Dim.
10. Drag the lever to the top: full lever, but only 35 %, because LIMITER sets the ceiling. Under that ceiling the label stays grey, even at full lever.
11. Tap MAINS to turn the strip off.
12. Tap LIMITER on the rail: it turns off, even while MAINS is off.
13. Tap MAINS: on at the full lever, and the supply limit returns.

Recap: MAINS turns the strip off; LIMITER caps it at a third. Use LIMITER at night, or to keep a small supply cool.

## Reference
| Control | Where | What it does | Range | Default |
|---|---|---|---|---|
| THRUST lever | Left of the photo | Drag: the handle follows the finger, 311 photo pixels for the whole travel. Still tap above photo y 259.2 (of 720): +1/23; below: -1/23 | 0 to 100 % requested | 59 % (level 150 of 255) |
| MAINS | First of the four switches, top right of the photo; "Mains" on the rail | Strip off or on. Tap toggles; a vertical slide or flick of 10 photo pixels sets it (down off, up on) | On / Off | On |
| LIMITER | Third switch; "Limiter" on the rail | Master level x 0.35 | Full / Dim | Full |
| Master level | Left column | What the console asks of the strip, before the power limit: (100 % - pull) x 0.35 with LIMITER; 0 while MAINS is off | 0 to 100 % | 59 % |

## Good to know
- The master level is worked out from the lever only while MAINS is on (`theme.py` `_brightness`). A level of 0 turns MAINS off (`host.py` `_on_brightness_change`), which is why the bottom of the lever switches the strip off and the lever cannot switch it back on. MAINS with the lever at the bottom stays off: `_activate('sw0')` asks for level 0.
- While MAINS is off and THRUST is at the bottom, the left column says "Mains off: thrust is at zero. Raise it first." Tapping MAINS then leaves it off (`theme.py` `_dashboard`, `_activate`).
- LIMITER can be changed while MAINS is off, and it takes effect when MAINS comes on (`theme.py` `_activate`: `sw0` sets level x 0.35 if `limit`; `_brightness` acts only while MAINS is on).
- The tap threshold is a fixed line on the photo (photo y 259.2 of 720), not the handle's position: a tap above it brightens wherever the handle is (`theme.py` `_release`).
- A switch needs 10 photo pixels of vertical movement, more vertical than sideways, at any speed: a slow slide works the same as a flick. A movement the way the switch already points does nothing. Shorter or sideways movements count as a tap (`theme.py` `_release`).
- On 565 LEDs and a 5.6 A supply the power limit starts at about half master level, so most of the top of the lever makes little difference to the real strip there (`multi/driver/power_governor.py`). With the default look (565 LEDs, 5.6 A), LIMITER keeps the strip under the limit. With SPECTRUM a full lever under LIMITER is still limited (about 0.9): SPECTRUM lights every LED fully (`multi/driver/power_governor.py` `govern_frame`; `effect.py` `compute`).
- MAINS off submits black at once, even mid-frame ("off wins", `host.py` `_on_brightness_change`). Saved state keeps MAINS off across a restart, but the master level is then forced to 0 and worked out again from the lever when MAINS goes on (`host.py` `__init__`).
