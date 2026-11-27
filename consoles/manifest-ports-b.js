/* Browser ports of the led-console Pygame consoles (batch B): Engine Bay and Helm Desk. */
window.RD_CONSOLES_PORTS_B = [
  {
    slug: "engine-bay",
    title: "Engine Bay",
    blurb: "A photographed starship engine panel whose levers, valve wheel, joystick, gauges and patch sockets drive a 565 LED strip.",
    href: "consoles/port-engine-bay/index.html",
    kind: "browser port",
    ported: "The full 1920x720 layout: the dashboard on the left, the photo panel with its real image layers (thrust lever, valve wheel with fling and coast, joystick hold and flick, opacity and hue drift gauges, four lever switches, twelve pigment sockets with glows, sixteen zone buttons, four knob buttons with tap step and hold sweep, reverse trim) and the quick rail on the right. Panel, Patch and Zones views, the LED SETUP screen (LED count, supply, colour order), Tab, arrow and Enter keys, mouse and multi-touch. The Engine Bay LED effect, the frame compute and the power governor are ported line for line and feed the computed strip, the lamp dots on the photo and a simulated strip under the screen.",
    missing: "The CONSOLES button goes back to the projects page instead of opening the console picker. Not ported: the four-tap system menu, saving state and settings (everything resets on reload), the remote control socket, the screen flip and dimmer, and real SPI output. The page starts with the measured strip settings rather than opening SETUP on first run, and the colour order setting only changes the label. Long frame sequences are thinned (the thrust lever has 49 of its 98 poses) and the art is recompressed. Sparkle noise is random, so frames never match the Pi exactly."
  },
  {
    slug: "helm-desk",
    title: "Helm Desk",
    blurb: "A photographed starship helm: every lever, knob, jack, stick and jellyfish jar on the desk drives a 120 LED strip, and the pilot can look up through the viewport and jump to lightspeed.",
    href: "consoles/port-helm-desk/index.html",
    kind: "browser port",
    ported: "The desk with its real image layers and touch zones: thrust lever, valve wheel, centre stick (speed and steer) and right stick (bands and shift) with the linked left stick, ten toggles, thirteen knobs (drag around or tap to step), two gauges, 32 pigment jacks with glows, preset and gem buttons, the reverse gland, the chase key, the living jellyfish jars and galaxy, and conduit glows tinted by the computed strip. SETUP (LED count, supply, colour order), the three-tap lights reset in the top left corner, looking up into the viewport, the engine spin-up and the hyperspace clip, looking back down, and the V and J keys. The helm LED effect, the viewport lamp wash and the power governor are ported line for line and drive a simulated strip under the screen.",
    missing: "The CONSOLES button goes back to the projects page instead of opening the console picker. Not ported: the USB joystick and its three profiles with their LED overlay, steering the jump view, the four-tap system menu, saving state and settings (everything resets on reload), the remote control socket, the screen flip and dimmer, and real SPI output. The page starts with the default 120 LED settings rather than opening SETUP on first run, and the colour order setting only changes the label. Frame sequences are thinned (for example the spin-up has 16 of its 60 frames, the sticks 11 of 21 poses), the hyperspace clip is cut to the part after the jump at a lower resolution, and the art is recompressed. Sparkle noise is random."
  }
];
