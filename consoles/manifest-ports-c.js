/* Browser ports of the led-console Pygame consoles (batch C): Drawn Light, Studio, Little Painter and the original 10-panel deck. */
window.RD_CONSOLES_PORTS_C = [
  {
    slug: "drawn-light",
    title: "Drawn Light",
    blurb: "Draw with a finger on a 2:1 grid; a 565 LED strip laid along a shape on the canvas shows the drawing, segment by segment.",
    href: "consoles/port-drawn-light/index.html",
    kind: "browser port",
    ported: "The 1920x720 screen: the mode rail (Loop, Path, Ripples, More/Frames, Mirror and Scan toggles), the 1440x720 canvas with the grid, the tube, LED dots and glow, segment badges, boundary ticks, path tracks, onion skin, hints and toasts, and the DRAW / STRIP / MIX panel (colour, brush, fade, speed, symmetry, beam, the six frame thumbnails with play/pause, the segments bar with boundary dragging, Add / Split / Remove, Start and Stop steppers with hold-to-repeat, the five strip shapes, effect, level, blend, grid size, brightness, Pause all, Clear segment). The engine is ported from engine.py and dl_math.py: the boot demo, loop replay with recorded timing, path comets, ripples, six-frame flip books, n-fold rotating mirror, sweep/radar/pulse scan, bilinear LED sampling, the wave/plasma effect underneath and the over/add/screen blend. Mouse and up to three drawing fingers. The simulated strip shows the computed frame times brightness.",
    missing: "SETUP (LED count, supply, colour order) only shows a message. The drawing is not saved between visits. No power governor, corner-code system menu, screen flip, dimmer or 30/60 fps pacing. CONSOLES opens the browser port of the picker. Smoothing and stamp maths follow the Python but are not bit-exact (the Python batches stamps with numpy; this port stamps them one by one)."
  },
  {
    slug: "studio",
    title: "Studio",
    blurb: "A timeline LED desk: lanes of the strip hold effect blocks over time, the show loops and every edit is live.",
    href: "consoles/port-studio/index.html",
    kind: "browser port",
    ported: "The 1920x720 desk: header (brightness bar, SETUP, power ON/OFF, CONSOLES), the SHOW / SEGMENTS / SHOWS rail, the timeline (PLAY/STOP, time readout, loop length -5s/+5s, ruler seek, add a block by tapping a track, move and resize blocks by dragging, lane heads open SEGMENTS), the block editor drawer (ten effects, speed, intensity, twelve palettes, colour wheel with saturation/value square, FX/BG/CS slots, R G B and Kelvin sliders, recent colours, fade, DUP, DELETE with tap-again confirm, DONE), SEGMENTS (lanes with on/off, ADD, DEL, NAME, start/stop/offset/group/space/segment brightness, REV, MIRROR, ALL LANE), SHOWS (the four factory shows as cards, LOAD, NEW, DUPLICATE, RENAME, DELETE) and the on-screen keyboard for names. Playback is ported from engine.py (lanes painted in order, ALL lane last, crossfades on block changes, WLED-style grouping/spacing/mirror/reverse/offset) with the ten effects from effects/ and the real OpenSimplex noise grids for Fire and Plasma; the LED preview bar and the simulated strip show the frame times master brightness.",
    missing: "SETUP only shows a message. Shows and desk state are kept in memory only, not saved between visits. The remote-control socket, corner-code system menu, screen flip, dimmer and power governor are not ported. Twinkle uses the browser's random numbers, so its sparkles differ from the Pi's. CONSOLES opens the browser port of the picker."
  },
  {
    slug: "little-painter",
    title: "Little Painter",
    blurb: "A drawing and colouring app for a small child: freestyle painting, colouring pages that ting as each shape is filled, and a tidy finish.",
    href: "consoles/port-little-painter/index.html",
    kind: "browser port",
    ported: "The 1920x720 screen: EASY / COMPLEX / FREESTYLE (each keeps its own picture), round, crayon, spray and rainbow brushes, eraser, the size slider with its ghost, the colour wheel and black-to-white shade bar, UNDO, CLEAR, the picture picker with all 18 colouring pages (pages.py line art rendered once with pygame), the outline over the paint, a ting (WebAudio bells made in code, started by your first press) and a sparkle as each enclosed shape is half coloured, the automatic finish when all are done, DONE! with the region-by-region snap to her main colours (tidy.py rules) and BACK / AGAIN, SAVE and GALLERY with two-tap bin delete, and the volume slider. Little Painter drives no LEDs, so the simulated strip under the screen stays dark, as on the kiosk.",
    missing: "The page movies (70 MB of clips) are not included: MOVIE stays greyed, as the Pi shows it for a page without a clip. Freestyle's BALLOON and 3D model are not ported (their buttons are greyed). Saved drawings live only for the visit. Region numbering comes from a browser flood fill, not pygame's, so shape order can differ. CONSOLES opens the browser port of the picker."
  },
  {
    slug: "led-deck",
    title: "LED Console Deck (rig)",
    blurb: "The original 1024x600 brass-and-amber cockpit: ten control panels in an endless deck, steered by a spring-loaded shuttle lever.",
    href: "consoles/port-deck/index.html",
    kind: "browser port",
    ported: "The rig theme's deck at 1024x600: the brass chassis and orange headers, the shuttle lever (drag past 40% throw for the next or previous panel, springs back, detent flash), the panel ticker and the 01-10 dots, and the eased jump between panels. 01 Lamp Conduit (strip preview, stat tiles, layer on/off, the six pattern keys, the six Star Trek palettes, the PAUSE/ENGAGE hold), 03 Pattern Subroutine (ten effect cards with live previews, palette library) and 06 Master Control (power dome, MASTER LUMEN, HUE SHIFT, MASTER SPEED, PANIC with ten-second undo, readouts) follow panels.py. One effect layer through src/effects (the ten index and spatial effects, palette translation as panels.py does it) and frame_compute.py's brightness, hue rotation and speed drive a 300 LED simulated strip.",
    missing: "Only the default rig theme; minimal, fairy, monster, dream and bridge are not ported. 02 Chroma Array, 04 Kinetic Profile, 05 Sequence Library, 07 Chronometer, 08 Tape Recorder, 09 Strongroom and 10 Oscilloscope are simplified versions built from their labels and controls, not line-for-line ports. Not ported: CONDUIT MAP shape editor, PERFORM mode, saved scenes on disk, the A/B crossfader, tap tempo, LED setup, the Beyond the Glass games, Bluetooth and the ultrawide 1920x720 layouts."
  }
];
window.RD_CONSOLES_PORTS_C_SKIPPED = [];
