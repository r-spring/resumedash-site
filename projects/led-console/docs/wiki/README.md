# LED console wiki

Local documentation for the kiosk's consoles: what every control does, with a how-to video for each feature.

| Section | What is in it |
|---|---|
| [Build the LED kiosk](build/README.md) | Build your own kiosk: parts, wiring, the card image, the first start, and each console. Start here. |
| [Studio](studio/README.md) | The timeline LED desk: every page and control, one video per feature |
| [Engine Bay](engine_bay/README.md) | The photo-panel light control: lever, wheel, stick, sockets, knobs, dials, zones (13 videos) |
| [Drawn Light](drawn_light/README.md) | Draw-on-grid light: Loop, Path, Ripples, Frames, mirror, scan, segments, mix (19 videos) |
| [Little Painter](little_painter/README.md) | The child's painting console: brushes, colours, colouring pages, balloon and 3D, gallery (11 videos) |
| [Light Playground](playground/README.md) | Draw on the strip, effects, the grown-ups menu, shapes, save and load (15 videos) |
| [Helm Desk](helm_desk/README.md) | The starship bridge: thrust, wheel, flight sticks, switches, jacks, dials, viewport and a USB flight stick (16 videos) |
| [Gestural](gestural/README.md) | The gesture looper: draw loops as light, dub, mute and solo, tempo, Sculptor, Mixer, Cockpit, presets, setup (16 videos) |
| [Console picker](picker/README.md) | Choosing a console, the flipped screen, the corner code (2 videos) |
| [System menu](system/README.md) | Wi-Fi, Bluetooth, password, LEDs, screen and volume, games, version, power (14 videos) |
| [Video gallery](../videos/index.html) | Every video beside its script, in a browser |
| [Making the videos](demo-videos/authoring-guide.md) | How the videos are recorded, and how to write a new one |

The videos are in `docs/videos/<console>/`. They are rendered files and are not in git: run
`.venv/bin/python tools/demo_videos/make_video.py <console>` to make them again (a few minutes each).
Each video has a `.srt` (its captions with times) and a `.md` (its script as text) beside it, and those are in git.
Each console's parts are also joined into one `<console>-complete.mp4` with a chapter per part
(`tools/demo_videos/make_combined.py <console>`); the gallery links it beside every part.

Not documented here yet: the web remote.
