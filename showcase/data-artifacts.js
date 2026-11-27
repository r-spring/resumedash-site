// Interactive pages brought in from published Claude artifacts.
// Each entry is packaged as a standalone page under showcase/art-<slug>/.
window.RD_SHOWCASE_ARTIFACTS = [
  {
    slug: "drawn-light-console",
    title: "Drawn Light Console",
    group: "LED consoles",
    summary: "The screen shows the shape your strip is bent into, laid over an x/y grid. You draw on the grid and every LED lights with whatever is under it.",
    tryThis: [
      "Draw a stroke on the grid and watch it replay on the LED tube",
      "Switch the rail mode from Loop to Path or Ripples",
      "Open the Mix tab and change the effect underneath or the grid size"
    ],
    href: "showcase/art-drawn-light-console/index.html",
    shot: "showcase/shots/art-drawn-light-console.jpg",
    changes: "Removed the hosting wrapper's head markup and rebuilt a clean head (doctype, utf-8 charset, viewport, the same base styles, the page's own title and font links); added a fixed Back to projects link. Page content unchanged."
  },
  {
    slug: "helm-desk-controls",
    title: "Helm Desk Controls",
    group: "LED consoles",
    summary: "Every button on the desk is its own light show: 23 buttons, 23 different effects, each with its own colour combination. Press one to switch.",
    tryThis: [
      "Press a preset button in the 23 presets list to change the strip effect",
      "Hold and drag a joystick on the desk photo to steer the motion",
      "Tap the top-left jellyfish jar three times for lights on"
    ],
    href: "showcase/art-helm-desk-controls/index.html",
    shot: "showcase/shots/art-helm-desk-controls.jpg",
    changes: "Clean head and Back to projects link added; the embedded desk photo (327 KB data URI) moved to img-1.jpg (1440 x 540, JPEG q80) and referenced relatively. Content unchanged."
  },
  {
    slug: "studio-console",
    title: "Studio Console",
    group: "LED consoles",
    summary: "Real pygame renders of the timeline desk, captured headless at the panel's 1920×720. Each render is numbered and annotated with what every control on that page does.",
    tryThis: [
      "Use the numbered buttons 1 to 7 at the top to jump between renders",
      "Compare the SHOW, SEGMENTS and SHOWS pages",
      "Read the block editor's EFFECT and COLOR tabs side by side"
    ],
    href: "showcase/art-studio-console/index.html",
    shot: "showcase/shots/art-studio-console.jpg",
    changes: "Clean head and Back to projects link added. Small embedded renders (all under 150 KB) left inline. Content unchanged. Second summary sentence is a light paraphrase of the page's intro and captions."
  },
  {
    slug: "looper-redesign",
    title: "Looper Redesign",
    group: "LED consoles",
    summary: "Readable text, no wasted space. Every button is only as big as its label, the track buttons stack in two rows, PLAY is gone and CLEAR ALL is a plain tap.",
    tryThis: [
      "Compare the PROPOSED version 2 render with the TODAY layout below it",
      "Scroll the What changes, in numbers table",
      "On a phone, swipe the renders sideways to see the full 1920 x 720 panel"
    ],
    href: "showcase/art-looper-redesign/index.html",
    shot: "showcase/shots/art-looper-redesign.jpg",
    changes: "Clean head and Back to projects link added; the two published PNG renders copied alongside unchanged. Static explainer: no interactive controls. Content unchanged."
  },
  {
    slug: "gestural-console-manual",
    title: "Gestural Console Manual",
    group: "LED consoles",
    summary: "Every control on the Gestural console, panel by panel, taken from its code. Each panel has the real screen with numbered controls, a live demo you can play with, and the quirks that trip people up.",
    tryThis: [
      "Use the section tabs (Looper, Sculptor, Mixer, Cockpit) to jump between panels",
      "Click the numbered markers on a panel screenshot to see what each control does",
      "Play with the live demo in each panel section"
    ],
    href: "showcase/art-gestural-console-manual/index.html",
    shot: "showcase/shots/art-gestural-console-manual.jpg",
    changes: "Clean head and Back to projects link added; the five published panel PNGs copied alongside unchanged. Content unchanged."
  },
  {
    slug: "touch-atlas",
    title: "The Touch Atlas",
    group: "LED consoles",
    summary: "Every interactive portion of the LED console's glass, all nine panels and the games layer, audited element by element. It shows where each target lives, what your finger can do, and proof the hit region matches the pixels.",
    tryThis: [
      "Jump to a panel family with the links under the totals (The Dream, The Rig Deck, Minimal...)",
      "Expand a Fixed in the audit round list to see what changed",
      "Open Deliberate exceptions to read the documented edge cases"
    ],
    href: "showcase/art-touch-atlas/index.html",
    shot: "showcase/shots/art-touch-atlas.jpg",
    changes: "Clean head and Back to projects link added. Content unchanged. Summary lightly condensed from the page's opening sentence."
  },
  {
    slug: "six-new-worlds",
    title: "Six New Worlds",
    group: "LED consoles",
    summary: "A dreamscape mockup for the 1920:720 glass with a 60-cell LED strip, where the mouse stands in for a finger. It holds six worlds, from the Siren Shallows to the Dream Garden, plus the production plan behind them.",
    tryThis: [
      "Switch worlds with the tabs (The Whale Pod, The Islands...) or keys 1 to 6",
      "In The Siren Shallows, pop the bubbles or drag a clam open",
      "Press the theme button to cycle auto, dark and light"
    ],
    href: "showcase/art-six-new-worlds/index.html",
    shot: "showcase/shots/art-six-new-worlds.jpg",
    changes: "Clean head and Back to projects link added; 17 embedded scene images over 150 KB (6 unique) moved to img-1..6.jpg, resized to 1600 px wide at JPEG q80, and 6 embedded MP4 loops moved to media-1..6.mp4 unchanged. Page went from 10.5 MB to a 2.7 MB HTML file plus assets. Summary paraphrased from the page's header and tab labels."
  },
  {
    slug: "strip-sections-lab",
    title: "Strip Sections Lab",
    group: "Touch Light / Lumi",
    summary: "Device mock at the real 320×480. Arrows top-left and top-right move between panels, and the bottom bar is the live strip on every panel.",
    tryThis: [
      "Press Power on and drag the Brightness slider",
      "Use Split x2, x3 or x5 to cut the strip into sections",
      "Change a section's Start LED and End LED with the steppers"
    ],
    href: "showcase/art-strip-sections-lab/index.html",
    shot: "showcase/shots/art-strip-sections-lab.jpg",
    changes: "Clean head and Back to projects link added. Content unchanged; it remembers the last preset in this browser's localStorage, already wrapped in try/catch."
  },
  {
    slug: "lumi-keys",
    title: "Lumi Keys",
    group: "Touch Light / Lumi",
    summary: "Lumi Keys: a kid synth for the light instrument. Tap a key: light and sound together.",
    tryThis: [
      "Tap a coloured key to play a note and light the strip",
      "Pick a different VOICE (Bell, Blip, Buzz, Drum...)",
      "Use the arrows to reach the 8-step sequencer and press PLAY"
    ],
    href: "showcase/art-lumi-keys/index.html",
    shot: "showcase/shots/art-lumi-keys.jpg",
    changes: "Clean head and Back to projects link added. Content unchanged. Sound uses Web Audio after the first tap."
  },
  {
    slug: "haunted-town",
    title: "Haunted Town",
    group: "Touch Light / Lumi",
    summary: "Haunted Town: the control room. Twenty attractions for the light instrument.",
    tryThis: [
      "Tap a district tile (Ghost Hotel, Storm, Witch...) to start its attraction",
      "Use the arrows to walk the town to the music wing",
      "Hold the Light Studio bar to open it"
    ],
    href: "showcase/art-haunted-town/index.html",
    shot: "showcase/shots/art-haunted-town.jpg",
    changes: "Clean head and Back to projects link added. Content unchanged. Sound uses Web Audio after the first tap."
  },
  {
    slug: "lumi-sound-rooms",
    title: "Lumi Sound Rooms",
    group: "Touch Light / Lumi",
    summary: "Five mock-ups for new sound projects on Lumi. Each has its own look and five screens, drawn at the screen's real 480 × 320 pixels and shown here scaled to fit.",
    tryThis: [
      "Jump between rooms with the chips (Tidepool, Switchyard, Cyanotype, Orrery, Overprint)",
      "Compare the five screens of each room",
      "Read the build notes under each mock-up"
    ],
    href: "showcase/art-lumi-sound-rooms/index.html",
    shot: "showcase/shots/art-lumi-sound-rooms.jpg",
    changes: "Clean head and Back to projects link added. Content unchanged (the mock-up screens are pictures only, as the page says)."
  },
  {
    slug: "lumi-game-lab",
    title: "Lumi Game Lab",
    group: "Touch Light / Lumi",
    summary: "Play that teaches, and the first shapes of harmony: ten small games and layouts where the picture and lights answer at once and the speaker answers 200 ms later.",
    tryThis: [
      "Choose a game with the chips (Drafts by ear, Match the sound, Falling lane...)",
      "Tap the eight keys on the device mock to play",
      "Change the Speaker lag or Tempo settings"
    ],
    href: "showcase/art-lumi-game-lab/index.html",
    shot: "showcase/shots/art-lumi-game-lab.jpg",
    changes: "Clean head and Back to projects link added. Content unchanged. Summary is the page's single intro sentence."
  },
  {
    slug: "salt-sauna-logo-motion",
    title: "Salt & Sauna Logo Motion",
    group: "Salt & Sauna",
    summary: "76 ways to give the salt & sauna lockup some life, from a wiped-clear sauna window to salt grains forming the name. Every idea plays live, and nothing here touches the real site.",
    tryThis: [
      "Pick a concept tab (Cold-Air Mist, Glass Tide, Golden Hour...) to watch it",
      "Press Replay to run an animation again",
      "In a steam concept, switch the Scene to Linehouse and English Bay"
    ],
    href: "showcase/art-salt-sauna-logo-motion/index.html",
    shot: "showcase/shots/art-salt-sauna-logo-motion.jpg",
    changes: "Clean head and Back to projects link added. Content unchanged. It remembers the last open tab in localStorage, already wrapped in try/catch. One demo (blow on it) asks for the microphone when you use it, and falls back to press-and-hold without it."
  },
  {
    slug: "quest-card",
    title: "Quest Card — What We Built",
    group: "Quest Card",
    summary: "A gifting platform that turns a heartfelt adventure into a custom-illustrated card, printed and mailed to someone you love. We ran one real gift order through every step against live infrastructure and watched it complete.",
    tryThis: [
      "Look at the generated card cover and details card",
      "Follow the seven-step fulfillment pipeline",
      "Read the What's next roadmap"
    ],
    href: "showcase/art-quest-card/index.html",
    shot: "showcase/shots/art-quest-card.jpg",
    changes: "Clean head and Back to projects link added. Static project recap with no interactive controls. Content unchanged; the details card shows test data (an E2E test gifter and a $50 test contribution)."
  },
  {
    slug: "marrowmere-rigs",
    title: "Marrowmere Character Rigs",
    group: "Marrowmere",
    summary: "Every character plays every behaviour its part needs, live in Godot, in the game's 16-bit look, without rendering a video per animation. A new routine costs a few lines of data, not a new render.",
    tryThis: [
      "Look at the pilot four characters' approved side poses",
      "Follow the pipeline steps from Grok stills to in-game rig",
      "Read the decisions table"
    ],
    href: "showcase/art-marrowmere-rigs/index.html",
    shot: "showcase/shots/art-marrowmere-rigs.jpg",
    changes: "Clean head and Back to projects link added. Static design spec with no interactive controls. Content unchanged."
  }
];

window.RD_SHOWCASE_ARTIFACTS_SKIPPED = [
  {
    title: "Salt & Sauna Redesigns",
    reason: "Marked private review and not production. It includes internal render-pipeline notes and file paths, plus aerial composites of a named proposed waterfront site."
  },
  {
    title: "Salt & Sauna Experience Lab",
    reason: "Contains email addresses: the business contact address, repeated throughout the mock pages."
  }
];
