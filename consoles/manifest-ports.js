/* Browser ports of the Pygame-only consoles of the LED console project (multi_console/programs). */
window.RD_CONSOLES_PORTS = [
  {
    slug: "picker",
    title: "Consoles (picker)",
    blurb: "The console selector the launcher shows after a console's CONSOLES button: one button per console, BACK and FLIP SCREEN.",
    href: "consoles/port-picker/index.html",
    kind: "browser port",
    ported: "Same layout, font and colours as programs/picker/main.py (verified against a render of the Python code). Tapping a console opens its browser port; the console you came from is highlighted and BACK (or 60 s without a touch) returns to it; FLIP SCREEN turns the screen and touch upside down for every ported console (kept in this browser). PLAYGROUND opens the src/ deck port (port-deck), the app that console runs.",
    missing: "Nothing is launched or written to choice.json; the four-tap system menu corner code only shows a note (the system menu is not ported). Links to consoles ported by other agents (engine bay, helm desk, drawn light, studio, little painter, deck) work only once those folders exist. The picker drives no LEDs, so its strip stays dark."
  },
  {
    slug: "gestural",
    title: "Gestural Console",
    blurb: "Four touch views (Looper, Sculptor, Mixer, Cockpit) of the same four looping light tracks, drawn with a finger and played on a WS2812B strip.",
    href: "consoles/port-gestural/index.html",
    kind: "browser port",
    ported: "Line-by-line port of programs/gestural (main.py frame band, looper_deck, spline_sculptor, performance_mixer, cockpit_looper, touch_keypad SETUP) and its engine (Catmull-Rom spline, LoopTrack record/overdub/decay, scene presets, power governor), checked against renders of the Python code. Verified working: Looper ribbons record by drag (several fingers at once on touch), REC/DUB/CLR/MUTE/SOLO/BARS, PAUSE/RESET/CLEAR ALL, TAP and BPM nudge, QUANTIZE; Sculptor node add/drag and tools, speed buttons; Mixer faders, blend modes, buses, crossfader, BLACKOUT, MOTOR SNAP and the four punch-in FX pads; Cockpit knobs, faders, RECORD + ribbon drawing, track select; SAVE/LOAD of Last Session (also written automatically after half a second without input, as on the console, and restored on reload; kept in this browser's storage), PRESET cycling the four built-in scenes, SETUP (LED count, supply, colour order) resizing the strip; CONSOLES opens the picker. The simulated strip shows the frame the LED worker would send, after its power governor.",
    missing: "No SPI output or real LEDs; the remote-control socket, the system-menu corner code and the HDMI/headless handling are not ported. SysFont text (Cockpit labels, toast) uses DM Mono or pygame's FreeSans instead of the desktop system fonts. Saved scenes and settings live only in this browser. Text is drawn by the browser, so glyph shapes and widths differ by a pixel or so from SDL_ttf."
  }
];
window.RD_CONSOLES_PORTS_SKIPPED = [
  { name: "playground (Light Playground, full screen)", reason: "The Playground console runs the original src/ app, which another agent is porting as port-deck; the picker's PLAYGROUND button links there instead of a second copy." },
  { name: "system (system menu)", reason: "Not a console in the picker (reached by the four-tap corner code); it manages Wi-Fi, Bluetooth, power and games on the device, which has no meaning in a browser." },
  { name: "engine_bay, helm_desk, drawn_light, studio, little_painter", reason: "Reassigned to other agents (port-engine-bay, port-helm-desk, port-drawn-light, port-studio, port-little-painter); the picker links to those folders." }
];
