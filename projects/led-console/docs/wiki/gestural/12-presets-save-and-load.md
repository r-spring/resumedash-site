# Gestural 12: Factory presets, SAVE and LOAD

Video: [12-presets-save-and-load.mp4](https://github.com/bottobot/ResumeDash/releases/download/led-console-v1.0/gestural-12-presets-save-and-load.mp4) (1:41) · [captions](../../videos/gestural/12-presets-save-and-load.srt) · [script](../../videos/gestural/12-presets-save-and-load.md)

**PRESET** loads one of four factory shows, and **LOAD** brings back the loops the PRESETs replaced, for as long as the loops playing came from a show, even after you change the show or restart. **SAVE** writes your session to disk at once. Gestural also saves by itself half a second after input stops, so the session survives a restart. In this example the loops are your own: an orange-red Track 1 and a blue Track 2.

## Steps
1. Tap `PRESET`. The toast named it: COSMIC NEBULA, in violet, cyan, magenta and gold. Each show sets its own tempo and MASTER: here 120 BPM and 90 %.
2. Tap `PRESET` again. AURORA BOREALIS: emerald, teal, violet and white, 96 BPM, MASTER 88 %.
3. Tap `PRESET` again. STACCATO FIREFLIES: amber, lime, orange and red, 136 BPM, MASTER 85 %.
4. Tap `PRESET` again. CYBERPUNK PULSE: magenta, cyan, yellow and purple, 128 BPM, MASTER 95 %.
5. Tap `PRESET` again. After the fourth show it starts again at COSMIC NEBULA. The show's name appears only in the toast. Your own loops were kept when the first PRESET replaced them.
6. Tap `LOAD`. The toast said YOUR LOOPS BEFORE PRESET: orange-red and blue are back.
7. Tap `SAVE`. The toast said SESSION SAVED. It saves on its own too; SAVE confirms.

Recap: PRESET tries a show; LOAD straight after brings yours back.

## Reference
| Control | Where | What it does | Range | Default |
|---|---|---|---|---|
| `PRESET` | Top band, right | Loads the next show: Cosmic Nebula, Aurora Borealis, Staccato Fireflies, Cyberpunk Pulse, then around again (`next_preset`). The first tap after your own loops loads Cosmic Nebula; after a start that fell back to Cosmic Nebula, the first tap loads Aurora Borealis (`_preset_name`). Once you draw a take on any track, the loops are your own again, and the next tap loads Cosmic Nebula (`main.py` `update`, `next_preset`). | Four shows | Cosmic Nebula on the first tap |
| `LOAD` | Top band, right | While the loops playing came from a show (changed or not, also after a restart), it loads the loops the PRESETs replaced (toast `YOUR LOOPS BEFORE PRESET`); any changes you made to the show are lost. Otherwise, or when there is no such file, it loads Last Session (toast `LAST SESSION`). | — | — |
| `SAVE` | Top band, right | Writes Last Session at once and shows `SESSION SAVED`. It writes nothing when the session has not changed. | — | — |
| Autosave | — | Writes Last Session once input has been quiet for 0.5 s, and at the latest 5.0 s after a change. Also written at exit. | 0.5 s quiet; 5.0 s at most | — |
| Start-up | — | Loads Last Session. If it is missing or cannot be read, loads Cosmic Nebula (`_load_startup_scene`). | — | Cosmic Nebula |
| `SCENE ERROR: ...` | Toast | Shown when a scene cannot be read or cannot be kept. Nothing is changed. | — | — |

## Good to know
- Before a PRESET replaces your own loops, they are written to `scenes/before_preset.json`. Loops that came from a show, changed or not, are not written, so a second PRESET never overwrites yours. If the file cannot be written, the show is not loaded and the toast says `SCENE ERROR` (`main.py` `load_scene`, `BEFORE_PRESET_NAME`).
- LOAD brings the loops back while the loops playing came from a show, after changes and after a restart: Last Session's `preset` key records it. Drawing a take on any track (REC or DUB with a stroke) makes the loops your own, and LOAD loads Last Session again (`main.py` `update`, `load_scene`, `_session_scene`; `engine/track.py` `LoopTrack.drawing`).
- The order of the shows survives a restart: Last Session carries a `preset` key, which names the show the loops came from (`main.py` `_session_scene`, `_preset_of`).
- Each show sets the track names, colours, bars, levels, mute and solo, speed, phase, decay, smoothing, blend mode and loop points, plus the tempo and MASTER. Mixer routing, GAIN and the QUANTIZE grid are not in a scene (`engine/scene_store.py` `extract_scene_from_tracks`, `apply_scene_to_tracks`).
- Presets are ordinary JSON files in `scenes/`, installed only when missing, so a file you have changed is kept (`engine/scene_store.py` `install_starter_presets`).
- Last Session is written atomically (`engine/scene_store.py` `save_scene`, `multi/store.py` `atomic_write_json`).
- The autosave waits until input has been quiet for 0.5 s: no finger down, no mouse button held, no remote hold (`main.py` `maybe_persist`, `PERSIST_QUIET_S`, `PERSIST_DEADLINE_S`).
- The name of the loaded show appears only in its toast (`main.py` `toolbar_action`).
