/* AR sandbox gallery data. Every fact below comes from the owner's repositories
   (named in each entry's `source`), except the Bass Coast build entries at the end, which are the owner's
   own account; nothing here is taken from Instagram.
   Dates are the dates written in those files. */
window.RD_SANDSCAPES = [
  {
    id: "sensilab-unity-upgrade",
    title: "SensiLab Unity sandbox: upgrade study",
    when: "2026-09",
    kind: "experiment",
    blurb: "A working copy of SensiLab's (Monash University) from-scratch Unity rebuild of the AR Sandbox for Kinect 2, with water, fire, wind and geology simulations. This copy adds a runbook for porting it from Unity 2017.4 to Unity 6, an analysis of its depth-to-contour pipeline and a go/no-go checklist for the Kinect v2 driver on a modern Unity.",
    images: [
      { src: "sandscapes/img/sensilab-ramps.jpg", w: 1400, h: 1024, caption: "Colour ramp textures shipped in the project (Assets/Sandbox/Textures), drawn as strips, including a colour-blind topography ramp." }
    ],
    source: "sensilab-ar-sandbox: README.md, UPGRADE.md, DEPTH_MESH_CONTOUR_PIPELINE.md, KINECT_SPIKE_CHECKLIST.md"
  },
  {
    id: "abyss-sprites",
    title: "Abyss sprites",
    when: "2026-07-12",
    kind: "creature",
    blurb: "Replaces the drawn-in-shader whale and squid silhouettes of the abyss game with bitmap flipbook sprites packed into a single texture atlas, leaving the creatures' behaviour unchanged. The whale frames are rendered top-down from a 3D model with a headless Blender script; the atlas holds swim, attack, idle and death clips.",
    images: [
      { src: "sandscapes/img/whale-swim.jpg", w: 888, h: 404, caption: "Sperm whale swim-cycle frames from assets/sprites-src/spermwhale_frames, placed on a dark background." },
      { src: "sandscapes/img/whale-attack.jpg", w: 890, h: 508, caption: "Sperm whale attack frames, jaw opening." },
      { src: "sandscapes/img/squid-frames.jpg", w: 984, h: 543, caption: "Squid frames: idle (top), attack (middle) and death (bottom), from assets/sprites-src/squid_frames." }
    ],
    source: "arsandbox: docs/superpowers/specs/2026-07-12-abyss-sprites-design.md, tools/sprites/, assets/sprites-src/"
  },
  {
    id: "electric-storm",
    title: "Electric Storm",
    when: "2026-07-11",
    kind: "world",
    blurb: "One of five extreme-contrast worlds added on 11 July 2026. The same day it was promoted to an abyss world where the whale and squid game runs, so its water was given a darker colour ramp to keep the creatures visible. Its world script also turns on contour lines and the reaction-diffusion overlay.",
    images: [
      { src: "sandscapes/img/electric-storm.jpg", w: 1400, h: 1050, caption: "Preview render with the Electric Storm colour map." },
      { src: "sandscapes/img/electric-storm-abyss.jpg", w: 1400, h: 1050, caption: "Preview of the abyss version, with the darker water ramp." }
    ],
    source: "arsandbox: docs/world-previews/ElectricStorm*.png, bin/electric-storm.sh, tools/make-palettes.py"
  },
  {
    id: "emerald-circuit",
    title: "Emerald Circuit",
    when: "2026-07-11",
    kind: "world",
    blurb: "An extreme-contrast world from the same 11 July set, also promoted that day to an abyss world for the whale and squid game. Its script turns on contour lines every 5 cm and the reaction-diffusion overlay.",
    images: [
      { src: "sandscapes/img/emerald-circuit.jpg", w: 1400, h: 1050, caption: "Preview render with the Emerald Circuit colour map." },
      { src: "sandscapes/img/emerald-circuit-abyss.jpg", w: 1400, h: 1050, caption: "Preview of the abyss version, with the darker water ramp." }
    ],
    source: "arsandbox: docs/world-previews/EmeraldCircuit*.png, bin/emerald-circuit.sh, tools/make-palettes.py"
  },
  {
    id: "crimson-eclipse",
    title: "Crimson Eclipse",
    when: "2026-07-11",
    kind: "world",
    blurb: "An extreme-contrast colour map from the 11 July set. The palette generator checks that neighbouring colour bands differ sharply in brightness, so the terrain reads as hard-edged rings.",
    images: [
      { src: "sandscapes/img/crimson-eclipse.jpg", w: 1400, h: 1050, caption: "Preview render with the Crimson Eclipse colour map." }
    ],
    source: "arsandbox: docs/world-previews/CrimsonEclipse.png, etc/CrimsonEclipse.cpt, tools/make-palettes.py"
  },
  {
    id: "obsidian-gold",
    title: "Obsidian Gold",
    when: "2026-07-11",
    kind: "world",
    blurb: "An extreme-contrast colour map from the 11 July set, alternating near-black, gold, orange and deep red bands.",
    images: [
      { src: "sandscapes/img/obsidian-gold.jpg", w: 1400, h: 1050, caption: "Preview render with the Obsidian Gold colour map." }
    ],
    source: "arsandbox: docs/world-previews/ObsidianGold.png, etc/ObsidianGold.cpt, tools/make-palettes.py"
  },
  {
    id: "prism-shock",
    title: "Prism Shock",
    when: "2026-07-11",
    kind: "world",
    blurb: "An extreme-contrast colour map from the 11 July set, cycling violet, yellow, magenta and green bands up to white peaks.",
    images: [
      { src: "sandscapes/img/prism-shock.jpg", w: 1400, h: 1050, caption: "Preview render with the Prism Shock colour map." }
    ],
    source: "arsandbox: docs/world-previews/PrismShock.png, etc/PrismShock.cpt, tools/make-palettes.py"
  },
  {
    id: "liquid-mercury",
    title: "Liquid Mercury",
    when: "2026-07-09",
    kind: "world",
    blurb: "The first entry on the A-list of certified world combinations: the default world with the MercuryFlow shader layered on top, so glowing liquid-metal wakes follow the simulated water currents. It runs on a Shadertoy-style overlay system that lets small fragment shaders such as galaxies, auroras and ember storms read the live terrain.",
    images: [],
    source: "arsandbox: etc/alist.txt, bin/alist-1-mercury-default.sh, AR-Sandbox-KnowledgeBase.md §5a"
  },
  {
    id: "easter-eggs",
    title: "Easter eggs",
    when: "2026-07-08",
    kind: "experiment",
    blurb: "Hidden surprises triggered by what visitors sculpt: a crater volcano, twin peaks, an enclosed lagoon, a completely flat box or the deepest dig. A watcher checks the terrain once or twice a second and fires a visual payoff from the existing effects; none of them add water.",
    images: [],
    source: "arsandbox: docs/superpowers/plans/2026-07-08-easter-eggs-first-five.md, docs/research/research-easter-eggs-2026-07-08.md, EggTriggers.cpp"
  },
  {
    id: "physarum",
    title: "Physarum living network",
    when: "2026-07-06",
    kind: "experiment",
    blurb: "An always-on slime-mould trail network grown by tens of thousands of simulated agents. It reaches toward basins that visitors dig, more strongly when they hold water, cannot enter deep water or climb the highest peaks, and is coloured chartreuse at the growing tips and violet along the settled backbone.",
    images: [],
    source: "arsandbox: docs/superpowers/specs/2026-07-06-physarum-living-network-design.md, docs/PHYSARUM_VALIDATION_HANDOFF.md"
  },
  {
    id: "deep-hunt",
    title: "Deep Hunt",
    when: "2026-07-05",
    kind: "creature",
    blurb: "Turned the whale-versus-kraken duel into a small ecosystem. A school of up to five squid lives in the deepest water, and its size follows how much deep water visitors have dug; one whale patrols the shallows and every two to three minutes dives to hunt the nearest squid.",
    images: [],
    source: "arsandbox: docs/superpowers/specs/2026-07-05-deep-hunt-ecosystem-design.md, AR-Sandbox-KnowledgeBase.md §4n"
  },
  {
    id: "reaction-diffusion",
    title: "Reaction-diffusion mode",
    when: "2026-07-04",
    kind: "experiment",
    blurb: "A Gray-Scott reaction-diffusion pattern that grows over the sand and changes with height: spots in the low ground, dense labyrinths at middle height and fat worms on the high ground. In the festival build it seeds itself and reseeds where the sand is disturbed.",
    images: [],
    source: "arsandbox: AR-Sandbox-KnowledgeBase.md §4m and §6a"
  },
  {
    id: "into-the-deep",
    title: "Into the Deep",
    when: "2026-07-02",
    kind: "installation",
    blurb: "A nautical installation designed for a music festival: six ocean worlds ordered as a descent from sunlit shallows to the abyss, switched with arcade buttons. It added bioluminescent crust that grows on undisturbed sand, glowing wakes in moving water, and a sperm-whale-versus-kraken game in which visitors dig channels so the whale can reach the kraken's lair.",
    images: [
      { src: "sandscapes/img/nautical-ramps.jpg", w: 1400, h: 1338, caption: "The six nautical colour maps (etc/*.cpt in the current repo), drawn from deep water on the left to peaks on the right." }
    ],
    source: "arsandbox: docs/superpowers/specs/2026-07-02-into-the-deep-design.md, AR-Sandbox-KnowledgeBase.md §4c–4g, etc/*.cpt"
  },
  {
    id: "fistbump",
    title: "Fistbump energy wave",
    when: "2026-06-30",
    kind: "experiment",
    blurb: "When two visitors bump fists over the sand, a glowing energy ring spreads from the point of contact and warps the projected colours at its wavefront. Designed on SARndbox 2.8, then ported to the 5.1 build; since the rule that the sandbox never adds water by itself, the ring is purely visual.",
    images: [],
    source: "arsandbox: docs/superpowers/specs/2026-06-30-fistbump-energy-wave-design.md, AR-Sandbox-KnowledgeBase.md §4a and §4l"
  },
  {
    id: "worlds-fork",
    title: "Fantasy worlds build",
    when: "2026-06-30",
    kind: "build",
    blurb: "An earlier fork of SARndbox 5.0 that added control-pipe commands for changing the look while it runs, shell-scripted switching between five fantasy worlds (Neon, Arctic Crystal, Alien Toxic, Volcanic Inferno, Inverted Neon), colour cycling and a texture-warping mode that bends an image along the terrain.",
    images: [
      { src: "sandscapes/img/fantasy-ramps.jpg", w: 1400, h: 1124, caption: "The five fantasy world colour maps from this build (etc/*.cpt), drawn from deep water on the left to peaks on the right." }
    ],
    source: "ar-sandbox-archive: ARSandbox-with-worlds/ (bin/, etc/, CONTROL_PIPE_README.md); arsandbox: AR-Sandbox-KnowledgeBase.md §9a"
  }
  ,
  {"id": "bass-coast-0", "title": "The Sandbox Lounge", "when": "", "kind": "installation", "blurb": "Crew of 12. Two seating areas around the sandbox, projection rigged from the trees, custom software projecting onto the ground, and signage, so visitors felt they were in a space of its own in the forest. It took a crew of 12 hundreds of hours. Built for Bass Coast music festival.", "images": [], "source": "Robert's own account (November 2026); no files for this build in the repositories"},
  {"id": "bass-coast-1", "title": "Clamshell seating and lanterns", "when": "", "kind": "installation", "blurb": "We built clamshell seating and rigged LED lanterns: laser-cut icosahedrons that our team designed and I manufactured at MakerLabs. Built for Bass Coast music festival.", "images": [], "source": "Robert's own account (November 2026); no files for this build in the repositories"},
  {"id": "bass-coast-2", "title": "A second unit floating above a dance floor", "when": "", "kind": "installation", "blurb": "As producer and team lead, I took us into more elaborate visual changes and a second unit: a housing rigged to the trees so it floated above the ground, creating a dance floor. Built for Bass Coast music festival.", "images": [], "source": "Robert's own account (November 2026); no files for this build in the repositories"},
  {"id": "bass-coast-3", "title": "The sandbox, projected into the trees", "when": "", "kind": "installation", "blurb": "Crew of 3. Patrick built more elaborate software changes, which I installed and tested. I built two canvas screens and projected the view from inside the cabinet up into the trees above the installation. Built for Bass Coast music festival.", "images": [], "source": "Robert's own account (November 2026); no files for this build in the repositories"},
  {"id": "bass-coast-4", "title": "A grant and a proper cabinet", "when": "", "kind": "installation", "blurb": "Crew of 3. As producer I wrote the plan and budget and applied for a grant through the Bass Coast Art Grant program. I recruited another friend to design and build our first proper cabinet, the one we still use today. Built for Bass Coast music festival.", "images": [], "source": "Robert's own account (November 2026); no files for this build in the repositories"},
  {"id": "bass-coast-5", "title": "Learning the software, first cabinet", "when": "2016", "kind": "installation", "blurb": "I taught myself enough Linux to install an early version of Oliver Kreylos's AR Sandbox software, and built our first cabinet at home with hardware I supplied. My creative partner, Patrick Fletcher, worked remotely on changes to the software so visitors could press arcade buttons to change colour maps and other functions. We met on site, assembled and calibrated it, and ran our first successful art installation. Built for Bass Coast music festival.", "images": [], "source": "Robert's own account (November 2026); no files for this build in the repositories"},
  {"id": "repairs", "title": "Repairs at other sandboxes", "when": "", "kind": "installation", "blurb": "Robert has repaired AR sandboxes at Science World in Vancouver, the Pacific Museum of Earth at UBC, and the Hawaiian Islands Humpback Whale National Marine Sanctuary Visitor Center in Kīhei, Maui.", "images": [], "source": "Robert's own account (November 2026); photos are on his Instagram"}
];
