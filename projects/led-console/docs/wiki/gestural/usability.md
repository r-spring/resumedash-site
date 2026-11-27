# Gestural: how the strip, MASTER, QUANTIZE, taps and saving behave

Five parts of Gestural act on the whole console rather than on one tab: the strip, MASTER, QUANTIZE, a tap on an empty ribbon, and saving. This page says how each works. The topic pages give every control.

## The strip

- On `1 LOOPER` and `2 SCULPTOR` the strip shows the four-track Looper mix. Sculptor edits Track 1, but the strip keeps all four loops: opening Sculptor does not take Tracks 2 to 4 off the strip.
- On `3 MIXER` and `4 COCKPIT` the strip shows that tab's own mix while the tab is open. The Mixer's faders, pads and BLACKOUT, and the Cockpit's FREEZE, reach the strip only then.
- MUTE and SOLO apply on every tab, because they are flags on the loops (page 4).
- MASTER dims the strip on every tab (`main.py` `_strip_frame`).

## MASTER

- MASTER is the Cockpit's fader, 0 to 100 %. The top band shows it as `MASTER NN%`.
- Each show sets its own MASTER when it loads: 90 % in Cosmic Nebula, 88 % in Aurora Borealis, 85 % in Staccato Fireflies and 95 % in Cyberpunk Pulse.
- SAVE & APPLY in SETUP keeps the MASTER you have set, and every other setting: only the LED settings change (`main.py` `apply_settings`).

## QUANTIZE

- One grid is held by all four tracks. The Looper's `QUANTIZE` and the Cockpit's `QUANT` both set it, and both show it.
- Playback holds at each step of the grid. The stroke you drew is never changed, so FREE plays it smoothly again (`engine/track.py` `snapped_t`).
- Every start sets the grid to 1/16. The grid is not saved with the session (`ui/looper_deck.py` `DEFAULT_QUANTIZE`).

## A tap on an empty ribbon

- A tap on an empty ribbon selects its row and records nothing.
- Recording starts once the finger has moved 12 px. The take starts at the moment the finger came down, so the start of the stroke is kept (`ui/looper_deck.py` `_on_touch_move`).
- With REC or DUB armed, the first touch records at once. Touching a row that is playing does not change its loop.

## Saving

- Last Session is written once input has been quiet for half a second, and at the latest 5 seconds after a change. It is also written at exit (`main.py` `maybe_persist`, `shutdown`).
- SAVE writes it at once and shows the toast `SESSION SAVED`.
- The session keeps the loops, their levels, speeds, phases, decay, smoothing, mute and solo. It does not keep GAIN, bus routing or the QUANTIZE grid.
- A PRESET keeps your own loops: they are written to `scenes/before_preset.json` first. LOAD brings them back, with the toast `YOUR LOOPS BEFORE PRESET`, while the loops playing came from a show, after changes to it and after a restart. Once you draw a take, LOAD loads Last Session (`main.py` `load_scene`, `update`).
- After a restart the console loads Last Session, or Cosmic Nebula if there is none (`main.py` `_load_startup_scene`).
