# Helm Desk 12: USB Flight Stick Profiles

Plug in a USB flight stick at any time. Starship Helm hot-plugs it and flies the bridge alongside touch across three switchable profiles: **PILOT**, **IMPACT** and **SPOTLIGHT**. Any joystick works, and a Logitech Extreme 3D Pro is preferred. In the videos, a drawing of the stick in the lower left shows which input is in use; the kiosk does not draw it.

## Videos

| Part | Video | Length | Captions | Script |
|---|---|---|---|---|
| 12a: PILOT, the first profile | [12a-pilot.mp4](https://github.com/bottobot/ResumeDash/releases/download/led-console-v1.0/helm_desk-12a-pilot.mp4) | 1:38 | [srt](../../videos/helm_desk/12a-pilot.srt) | [md](../../videos/helm_desk/12a-pilot.md) |
| 12b: IMPACT | [12b-impact.mp4](https://github.com/bottobot/ResumeDash/releases/download/led-console-v1.0/helm_desk-12b-impact.mp4) | 1:24 | [srt](../../videos/helm_desk/12b-impact.srt) | [md](../../videos/helm_desk/12b-impact.md) |
| 12c: SPOTLIGHT and the shared buttons | [12c-spotlight-and-buttons.mp4](https://github.com/bottobot/ResumeDash/releases/download/led-console-v1.0/helm_desk-12c-spotlight-and-buttons.mp4) | 2:25 | [srt](../../videos/helm_desk/12c-spotlight-and-buttons.srt) | [md](../../videos/helm_desk/12c-spotlight-and-buttons.md) |

## Steps

### 12a: PILOT, the first profile
1. Push the stick forward. The bands race on, and the desk's centre stick tilts too.
2. Pull it back. The bands race backward, and the reverse gland goes down.
3. Let the stick go. Centred: the slowest speed, not the speed from before.
4. Push the stick right. Right slides the bands along the strip.
5. Let it go. Centred: the bands slide back.
6. Twist the stick. The colours turn, and the helm wheel turns with them.
7. Let the twist go. Centred twist: the hue goes to 0.
8. Pull the lever back. The lever is brightness: the thrust lever follows it.
9. Push the lever fully forward.
10. Hold the trigger. The strip strobes white. In the videos, an amber label says full white is dimmed a little to protect the LEDs.
11. Hold the thumb button. Comets chase, and the key turns as if tapped. Let go: the bands come back.
12. Press the hat up twice. Up and down: one band more or fewer with each press.
13. Press the hat right twice. Right and left: wider or narrower bands.

Recap: PILOT: stick for speed and slide, twist for colour, lever for brightness.

### 12b: IMPACT, the second profile
1. Press buttons 11 and 12 together. The strip blinks twice, and "JOYSTICK: IMPACT" shows at the top for 2 seconds.
2. Push the stick right and hold it. The stick aims the colour, and sparks surge while you hold it. In the videos, an amber label says bright sparks are dimmed a little to protect the LEDs.
3. Let the stick go. The sparks die away; the new colour stays.
4. Flick the stick forward, again and again. Each flick: a burst of speed and sparks that eases off.
5. Twist the stick clockwise. The twist sets band width: wide now.
6. Let the twist go. Centred twist: middle width.
7. Pull the trigger, a few times. Each pull fires a white flash and a burst of sparks, and both jars stir.
8. Press the thumb button, a few times. Each press: a fast, mirrored shockwave for half a second.
9. Pull the lever right back.
10. Push it halfway forward. Forward of the back stop, pulse is on; further forward, faster.
11. Pull the lever right back. At the back stop, pulse is off.
12. Press the hat right. Hat left and right step through four colour pairs.

Recap: IMPACT: aim for colour, flick for speed, trigger to fire.

### 12c: SPOTLIGHT, and the buttons every profile shares
1. Press 11 and 12 together. The strip blinks three times, and "JOYSTICK: SPOTLIGHT" shows. One cyan spot; the bands behind it are dimmed.
2. Push the stick right. Left and right move the spot along the strip.
3. Press the thumb button. A mirrored twin of the spot appears.
4. Press it again. The twin goes.
5. Pull the stick back as well. Back widens the spot.
6. Push it forward. Forward shrinks it to a pinpoint.
7. Let the stick go. Centred: the spot is back in the middle.
8. Twist the stick. The twist changes the spot colour.
9. Press the hat up twice. Up and down: one to four spots.
10. Pull the lever right back. The lever sets how much pattern shows behind the spots: none at the back.
11. Hold the trigger. The spots throw white sparks. In the videos, an amber label says bright sparks are dimmed a little to protect the LEDs.
12. Press 11 and 12 again. One blink, and "JOYSTICK: PILOT".
13. Push the lever fully forward. In every profile, buttons 3 to 12 do the same jobs.
14. Press button 5. Buttons 3 to 6 pick colour pairs: 5 is violet to rose.
15. Press button 8. Buttons 7 to 10 toggle motion, spectrum, mirror and pulse: 8 is spectrum.
16. Press button 8 again.
17. Press button 12. It steps through which thirds are lit.
18. Press button 12 four more times. All three thirds are lit again.
19. Press button 11. Button 11 alone is wash: the colours warm.
20. Press button 11 again. Mains and the limiter are never on the stick, so a bumped button cannot black out the room.
21. Hold the helm wheel, then twist the stick. A finger always wins: the wheel does not move.
22. Tap the glass at the top.
23. Tap the glass to jump.
24. Push the stick right during lightspeed. The stick steers the view of the jump.
25. Tap the bottom edge to look back down.

Recap: SPOTLIGHT for movable spots; buttons 3 to 12 work in every profile. Back to video 1 for the tour.

## Reference

### Profile axes, triggers and hats (`joy_profiles.py`)
| Input | PILOT (1 blink) | IMPACT (2 blinks) | SPOTLIGHT (3 blinks) |
|---|---|---|---|
| Stick X | Band `shift`: the bands slide up to half a cycle each way, and return to where they were when the stick is centred | Hue aimed by the stick's angle; a surge of sparkle and bloom | Spotlight position along the strip (0 to 1) |
| Stick Y | Band `speed`: 0.1 plus 3.9 times the deflection. Forward runs the bands forward; back runs them in reverse. Centred drops speed to 0.1 | Hue aimed by the stick's angle; a surge of sparkle and bloom; a fast flick whooshes speed to 4.0 for one second | Spotlight size: forward for a pinpoint, back for wide |
| Grip twist | Hue, -180 to +180 degrees; centred sets hue to 0 | Band `width`, 0 to 1; centred is 0.5 | Spot hue; centred is cyan |
| Throttle lever | Master `brightness`, 0 to 255 | Pulse off at the back stop; forward of it, `pulse_rate` 0.2 to 2.0 Hz | Band pattern behind the spots: 30 % until the lever moves; back is none, forward is full |
| Trigger (button 1) | Held: 12 Hz white strobe | Pressed: gem burst and a 0.35 s white flash | Held: paint sparks onto the spots |
| Thumb (button 2) | Held: comet chase on; released: back to the setting before | Pressed: a 0.5 s mirror and speed 4.0 shockwave | Pressed: toggle a mirrored twin spot (at 1 minus the position) |
| Hat up or down | `bands` +1 or -1; repeats three times a second while held | `bands` +1 or -1 | Spot count +1 or -1 (1 to 4) |
| Hat left or right | `width` -10 % or +10 % | Previous or next preset palette | Spark `decay` -10 % or +10 % |

### Base buttons, shared across all three profiles
| Button or buttons | Action |
|---|---|
| 3 to 6 | Colour pairs: Blue-Teal, Teal-Gold, Violet-Rose, and Violet-White (`#c45cff` and `#fff6ee`, the desk default) |
| 7 to 10 | Toggle motion, spectrum, mirror and pulse |
| 11 alone | Toggle the warm candlelight wash. It acts when released, so the 11 and 12 combination never misfires |
| 12 alone | Step through which thirds are lit: all, left, middle, right, outer ends |
| 11 and 12 together, within 0.3 s | Next profile: PILOT, IMPACT, SPOTLIGHT, then PILOT again. Saved to `joystick.json` |

## Good to know
- Any joystick works as a fallback. A device whose name contains "extreme 3d" is preferred, then one whose name contains "logitech". A device whose name contains "touch" or "ilitek" is never used (`joystick.py` `JoystickManager.__init__`, `_rank`).
- The stick never reaches the corner codes, CONSOLES or SETUP (`main.py` `_joystick_event`; `theme.py` `handle_joystick`).
- Touch wins. A control that a finger holds ignores joystick writes (`theme.py` `_busy`).
- MAINS and LIMITER are never mapped to the stick, so a bumped button cannot black out the strip (`joy_profiles.py` module docstring).
- The stick's deadzone is 8 %. The 25 % aim threshold applies after that rescale, which is about 31 % of the stick's raw travel (`joystick.py` `apply_deadzone`; `joy_profiles.py` `STICK_DZ`, `AIM_DEFLECT`).
- A lever move smaller than 1/64 is ignored, so touch can keep the thrust while the lever rests. The lever's two ends always land (`joy_profiles.py` `JoyProfiles._lever`, `LEVER_STEP`).
- In PILOT, letting the stick back to centre drops speed to its minimum, 0.1, not to the speed before. Letting the twist go sets hue to 0. Reverse stays as the last push left it (`joy_profiles.py` `Pilot.stick`, `Pilot.twist`; module docstring).
- Each profile switch blinks the strip white once per profile number: each blink is lit for 0.12 s in a 0.24 s period (`fx.py` `blink`, `BLINK_ON`, `BLINK_PERIOD`). The name banner shows for 2 s (`joy_profiles.py` `LABEL_S`, `select`).
- The chosen profile is saved to `joystick.json` on each switch and used again after a restart (`joy_profiles.py` `select`, `load_profile`).
- The hat repeats three times a second while held, in every profile (`joy_profiles.py` `JoyProfiles.tick`, `HAT_HZ`).
- Opening LED SETUP lets go of every joystick momentary and ignores the stick until SETUP closes (`theme.py` `handle_joystick`, `tick`).
- During a lightspeed jump the stick steers the view, up to 64 px sideways and 24 px up or down (`viewer.py` `Steer`, `STEER_X`, `STEER_Y`).
