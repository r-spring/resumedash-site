/* Salt & Sauna design iterations from the three standalone preview repos
   (saltsaunamotionsite, the inlet site repository, saltsaunawarmthsite), oldest first.
   Dates are the repos' commit dates. Working history from the main SiteDev repo
   is supplied separately as window.RD_SITEWORK_DEV. */
window.RD_SITEWORK = [
  {
    slug: "motion-ideas",
    title: "Motion ideas for the coming-soon page",
    when: "2026-09-05",
    summary: "A first round of motion ideas laid over a capture of the live saltandsauna.ca coming-soon page, taken on 5 September 2026. Five ways to add a little life to the existing logo, without changing the words or the layout.",
    href: "sitework/motion-ideas/index.html",
    shot: "sitework/shots/motion-ideas.jpg",
    interactive: [
      {
        name: "Concept switcher",
        what: "Switch between the original page and five motion treatments (waterlight, ampersand breath, living underline, steam-clear arrival, and a combined pick). Each one is a set of CSS keyframe animations that a single data attribute turns on, inside a sandboxed iframe holding the captured page.",
        where: "Row of buttons at the top: Original, 01 Waterlight to 04 Steam-clear arrival, My pick: combined."
      },
      {
        name: "Pause, Replay and Phone view",
        what: "Freeze every animation (animation-play-state), replay the entrance, or shrink the preview to a 390 px phone frame.",
        where: "Buttons at the right of the description line, above the preview."
      }
    ],
    changed: "The first of these design rounds. The page inside the frame is the coming-soon splash as it was live at the time (wordmark, \"Coming Soon\" and an email signup); this round only proposed motion for it.",
    source: "saltsaunamotionsite/dist/first-round/index.html"
  },
  {
    slug: "motion-studio",
    title: "Motion Studio with the new landing page",
    when: "2026-09-05 to 2026-09-10",
    summary: "A shareable preview of the new landing page (introduction, values, founders and a section for waterfront partners) with a studio of canvas line-art animations for the hero, so the owners could compare and combine them.",
    href: "sitework/motion-studio/index.html",
    shot: "sitework/shots/motion-studio.jpg",
    interactive: [
      {
        name: "Five line-art hero studies",
        what: "Pick Chart to Horizon, Above / Below, One Cedar Line, Thermal Weather or The Tidal Knot. Each is a timed canvas drawing built from vector path data. Chart to Horizon draws the real English Bay shoreline from OpenStreetMap geometry and turns into a pen-drawn panorama. Each scene gets its own URL fragment, such as #charthorizon.",
        where: "Open \"Motion controls\" (top right of the hero). The studies are the first row of buttons."
      },
      {
        name: "Scrub the sequence",
        what: "Drag a slider to step through a scene's timeline. The renderers can jump to any time, so each scrub position always shows the same frame.",
        where: "Inside Motion controls, the sliders under the Wildlife / Replay / Freeze buttons."
      },
      {
        name: "Steam presets plus Linehouse / English Bay",
        what: "Choose one of four cold-air mist styles (a keyboard-operable radio group), then add the Linehouse / English Bay sequence to combine them. The pairing can be shared as a URL, such as #baylinehouse?steam=mistwinter.",
        where: "Motion controls, \"Cold-air mist + Linehouse / English Bay\"."
      },
      {
        name: "Wildlife",
        what: "Turn on occasional seals and gulls and a distant orca pod on a viewing clock. Wildlife pauses when the tab is hidden or the scene is frozen.",
        where: "Motion controls, the Wildlife button."
      },
      {
        name: "Freeze, Replay, Phone and Expand",
        what: "Freeze or restart the scene, preview it in a 390 px phone frame, or open the hero full screen (Fullscreen API).",
        where: "Motion controls, the row of buttons under the description."
      },
      {
        name: "Earlier experiments",
        what: "Thirteen earlier steam and concept studies (salt storm, steam glass, ember after dark and others) are kept for comparison.",
        where: "Motion controls, \"Earlier experiments & original page\"."
      },
      {
        name: "Signup form",
        what: "Email field with browser validation. In this preview it says that nothing was sent or saved.",
        where: "\"Keep me posted\" under the introduction."
      }
    ],
    changed: "The coming-soon splash became a full landing page with new copy, and the hero became an outline wordmark over selectable canvas scenes instead of CSS effects. Across the repo's history the five line-art studies arrived on 9 September, the OpenStreetMap shoreline and the pier panorama later that day, and the optional wildlife on 10 September.",
    source: "saltsaunamotionsite/dist/index.html"
  },
  {
    slug: "inlet-skyline",
    title: "Inlet chart-to-skyline study",
    when: "2026-09-11 to 2026-09-17",
    summary: "A separate review prototype that moved the hero to another stretch of waterfront. A nautical chart of the inlet tilts down into a pen-drawn downtown skyline, seen from Waterfront Park.",
    href: "sitework/inlet-skyline/index.html",
    shot: "sitework/shots/inlet-skyline.jpg",
    interactive: [
      {
        name: "Inlet to skyline scene",
        what: "The chart draws both shores, marks Waterfront Park, then tilts into the skyline. Drag on the scene or use the chart-to-view slider to explore the tilt. The scene is canvas drawing from OpenStreetMap coastline data and a vector skyline.",
        where: "Plays on load. Open \"Motion controls\" and choose \"Inlet → skyline\" for the sliders."
      },
      {
        name: "Waterfront skyline only",
        what: "The skyline on its own, drawn stroke by stroke, with a slider to scrub it.",
        where: "Motion controls, the \"Waterfront skyline\" button (also linked as \"Skyline-only version\")."
      },
      {
        name: "Studio carried over",
        what: "The same four line-art studies, steam presets, Linehouse combination, Wildlife, Freeze, Replay, Phone and Expand as the Motion Studio.",
        where: "Motion controls."
      },
      {
        name: "Signup form",
        what: "Email field with validation. It shows a preview notice instead of sending anything.",
        where: "\"Keep me posted\" under the introduction."
      }
    ],
    changed: "Same landing page and studio as the Motion Studio, but the default hero swapped the English Bay chart and pier panorama for the inlet chart and a downtown skyline, with credits for the chart reference and the skyline photo. Commits on 11 September made the chart tilt into the skyline without rotating, and on 17 September the review was tuned toward Waterfront Park.",
    source: "the inlet site repository/dist/index.html"
  },
  {
    slug: "elemental-warmth",
    title: "Elemental warmth design prototype",
    when: "2026-09-11",
    summary: "A standalone prototype that applied design feedback to the landing page: a warmer palette, more inviting type, a simpler hero and a stronger section rhythm. It keeps the existing copy and the chart-to-horizon animation, and was not published to saltandsauna.ca.",
    href: "sitework/elemental-warmth/index.html",
    shot: "sitework/shots/elemental-warmth.jpg",
    interactive: [
      {
        name: "Hero animation controls",
        what: "Pause, play or replay the chart-to-horizon animation. The animation runs in an iframe that exposes a small control API to the page. It pauses itself when scrolled out of view (IntersectionObserver) and respects reduced-motion settings.",
        where: "Round Replay and Pause buttons at the bottom right of the hero."
      },
      {
        name: "Hero call to action across the frame",
        what: "The \"Keep me posted\" button lives inside the animation iframe. It messages the page (postMessage), which scrolls to the signup form and puts the cursor in the email field.",
        where: "The light \"Keep me posted\" button in the middle of the hero."
      },
      {
        name: "Signup forms",
        what: "Two email forms validate the address, show a prototype notice and clear the field without sending anything.",
        where: "\"Follow the journey\" after the introduction, and \"First word when we open\" at the bottom."
      },
      {
        name: "Section navigation",
        what: "Header links jump to the experience, the founders' story and the waterfront-partners section.",
        where: "Top right of the header."
      }
    ],
    changed: "Published about two hours after the inlet study, but built from the English Bay landing page. The navy palette became ocean and teal with bone, sand, cedar and amber, set in locally hosted Instrument Serif and Manrope. The hero now has a single call to action, and new sections were added: a split introduction with a concept render, a full-width interior mood image (a generated concept image), staggered Heat / Ocean / Rest details, a larger founders section and a dark partners section.",
    source: "saltsaunawarmthsite/dist/"
  }
];
