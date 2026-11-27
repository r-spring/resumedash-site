window.RD_SHOWCASE = [
  {
    slug: "crimp-off",
    title: "Crimp Off",
    summary: "Crimp Off is a two player grip duel: a 3D printed frame with a central sliding sled and two independently adjustable finger grips, shown here as an interactive 3D model of the revision 16 locking-key prototype. Each hand can be set to a 90, 80, 70 or 60 mm reach, and the page shows the pull-to-win travel for every combination alongside a print and assembly guide.",
    tryThis: [
      "Drag the Player A and Player B sliders under Fit each hand to give the two players different reaches and watch the grips and pull-to-win distances change.",
      "Press Explode above the model, then choose a part from Inspect a component to see it on its own.",
      "Press Play motion to run the sled between the two finish points, or use the Top and Side view buttons."
    ],
    technique: "The 13 printed parts are embedded in the page as raw vertex data and drawn by a small hand-written WebGL renderer with no 3D library, with sled and grip positions computed from the model's own reach and travel table.",
    href: "showcase/crimp-off/index.html",
    shot: "showcase/shots/crimp-off.jpg",
    changes: "Removed the Bambu Studio project, STL ZIP and per-part STL download links, and stripped the base64 print STLs from the embedded model data (the viewer geometry is unchanged), replacing them with one line saying print files are available on request; removed download links from the print guide and strength review, pointed their back links at index.html so they work from file://, adjusted two sentences that referred to downloads, and added a fixed Back to projects link. The source site's own page shows revision 16 (V16) although its README describes v17; it is packaged as found."
  },
  {
    slug: "lumi-keys-studio",
    title: "Lumi Keys Studio",
    summary: "Lumi Keys Studio is a browser prototype of the Lumi Keys touchscreen instrument turned sideways, with eight instrument panels drawn at the device's real 480 x 320 screen size and a looper that stores notes rather than audio. A simulated 400-pixel light strip divided into four octaves lights up as you play, in a choice of light formats.",
    tryThis: [
      "Press the keys A to ; on your keyboard (or tap the on-screen piano) to play notes and light the strip.",
      "Use the < and > arrows in the instrument header, or swipe the screen, to change instrument panel.",
      "Pick a different light format such as CHROMA or SPECTRUM, then press PLAY and switch on the 40 mm speaker preview to hear what the device speaker would lose."
    ],
    technique: "Every sound is synthesised in the browser with the Web Audio API, including sampler pads pre-rendered with an OfflineAudioContext, and the whole instrument is drawn on one canvas while the strip's estimated current draw is computed live from the lit pixels.",
    href: "showcase/lumi-keys-studio/index.html",
    shot: "showcase/shots/lumi-keys-studio.jpg",
    changes: "Rebuilt a clean standalone HTML document from the hosted copy (dropped the hosting wrapper skeleton and its styles, added lang, charset and viewport), kept the JavaScript files unchanged, added a fixed Back to projects link, and on screens 640 px wide or narrower gave the instrument bezel border-box sizing so it no longer overflows the page by 2 px."
  }
];
