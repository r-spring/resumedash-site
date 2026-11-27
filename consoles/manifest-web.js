/* Consoles from the LED console project that already had a web (HTML/JS) build,
   packaged to run as static pages from this folder (no server, no network). */
window.RD_CONSOLES_WEB = [
  {
    slug: "helm-desk",
    title: "Helm Desk",
    blurb: "The starship helm for the 1920x720 touchscreen, built from 147 photographic layers. Drag the throttle, wheel, sticks and toggles; tap the forward windows to look out, then tap the glass to spin the engine and jump to hyperspace.",
    href: "consoles/helm-desk/index.html",
    kind: "original web build",
    simulated: "The physical LED strip is not attached; the desk's own tube glows show the light. Frame sequences are reduced in size and the engine spin uses 30 of its 60 stills."
  },
  {
    slug: "engine-bay",
    title: "Engine Bay",
    blurb: "The engine-room console: a photographed control bank where every lever, wheel, switch, stick and stone moves as a real part and changes one lamp function.",
    href: "consoles/engine-bay/index.html",
    kind: "original web build",
    simulated: "The lamp glow drawn on the photo stands in for the LED strip."
  },
  {
    slug: "shader-studio",
    title: "Shader Studio",
    blurb: "A WebGL2 editor for the console's animated backgrounds: pick one of three skies, stack, reorder and tune shader effects live, compare before and after, or import your own GLSL.",
    href: "consoles/shader-studio/index.html",
    kind: "original web build",
    simulated: ""
  },
  {
    slug: "helm-agy",
    title: "Starship Helm (alternate)",
    blurb: "An alternate helm layout built on the same layered-photo engine, with gauges, specimen jars and an on-screen LED bar that follows the controls.",
    href: "consoles/helm-agy/index.html",
    kind: "original web build",
    simulated: "The LED bar along the bottom of the page simulates the strip."
  },
  {
    slug: "hollow-candle",
    title: "Hollow Candle",
    blurb: "Browser mockup of the bridge theme's starship soundboard: raise the shutter, sweep the dish, open a hail, pull the flare, draw the flame up the wick to jump, with synthesized sound.",
    href: "consoles/hollow-candle/index.html",
    kind: "original web build",
    simulated: "The glowing bar under the porthole simulates the LED strip."
  },
  {
    slug: "ossuary",
    title: "Ossuary Rooms",
    blurb: "Three themed console studies: a bone pipe organ you can play (Sedlec), a catacomb wall of motions (Catacombs) and a bone chapel desk (Evora), each with motion, color, brightness, pace and saved setups.",
    href: "consoles/ossuary/index.html",
    kind: "original web build",
    simulated: "Each room's glowing bone strip simulates the LEDs."
  }
];

window.RD_CONSOLES_WEB_SKIPPED = [
  { name: "Remote pages (helm, engine, studio, gestural remotes)", reason: "Phone controllers for the kiosk: the kiosk owns all state and answers over a WebSocket protocol, so without the Pi they show only a pairing screen. A faithful stand-in would mean re-implementing each console's control model; the helm and engine visuals are already packaged above as the full consoles." },
  { name: "Shader Studio panel demo", reason: "Depends on the studio pushing projects through IndexedDB and a BroadcastChannel, and on 14 MB of panel artwork; the studio itself is packaged." },
  { name: "Ossuary welcome (3D skeleton)", reason: "A three.js greeting scene rather than a console; needs about 20 MB of models, video and audio loaded by XHR." },
  { name: "Engine panels scroll, ship galleries, photos, iterate and stitch pages", reason: "Image galleries and internal review or stitching tools, not consoles; the stitch tool downloads files." },
  { name: "Helm viewfinder", reason: "Empty file in the repository." },
  { name: "Raspberry Pi 4 emulator dashboard", reason: "A wrapper around a VNC session and a telemetry stream from the emulator container; nothing runs without them." },
  { name: "Looper redesign mockups", reason: "Static design-review screens, not interactive." },
  { name: "System atlas", reason: "Project documentation page, not a console." }
];
