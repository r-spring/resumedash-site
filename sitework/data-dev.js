/* Salt & Sauna: iterations from the development repository (sitedev), oldest first. */
window.RD_SITEWORK_DEV = [
  {
    slug: "dev-coming-soon",
    title: "Coming-soon page",
    when: "2026-02 (first commit, 2026-02-20)",
    summary: "The first saltandsauna.ca page in the repository: the Playfair 'salt & sauna' lockup on a deep-blue gradient with film grain, a 'Coming Soon' line and a mailing-list signup. Everything later on this list grew out of this lockup.",
    href: "sitework/dev-coming-soon/index.html",
    shot: "sitework/shots/dev-coming-soon.jpg",
    interactive: [
      { name: "Staged reveal", what: "The two rows of the wordmark, the accent rule, 'Coming Soon' and the signup fade and slide in on a timed CSS keyframe sequence, with no JavaScript.", where: "On load, centre of the page." },
      { name: "Mailing-list signup", what: "Email field with browser validation and a JavaScript check, then a success state. The original posted JSON to a PHP endpoint that added the address to the mailing list; this copy only shows an inline note.", where: "Below the wordmark: type an email and press 'Join the List'." }
    ],
    changed: "First version in the repository; nothing earlier to compare. (In May 2026 a 'View our proposal' link to a pitch-deck flipbook was added; that link and page are not included.)",
    source: "sitedev/Site/index.html @ eaf70c1"
  },
  {
    slug: "dev-logo-motion",
    title: "Logo motion gallery",
    when: "2026-09-05 to 2026-09-09",
    summary: "A tabbed review gallery of 76 live ways to animate the 'salt & sauna' lockup: 58 hand-built demos on the real lockup (Bold, Sketchbook, Visible, Combined, Quiet tiers) plus 18 whole-page concepts from the Motion Studio, each running in a sandboxed frame. Every tab is a working demo with notes on timing, phones and reduced motion.",
    href: "sitework/dev-logo-motion/index.html",
    shot: "sitework/shots/dev-logo-motion.jpg",
    interactive: [
      { name: "Tabbed demo gallery", what: "Tabs and collapsible tier groups swap one live demo at a time; each has a Replay button and a strip naming its trigger and technique (CSS, canvas, SVG).", where: "Tab bar under the title; the tier pills (ChatGPT, Bold, Sketchbook, Visible, Combined, Quiet) expand each group." },
      { name: "Wipe the Glass", what: "The name sits behind a fogged sauna window drawn on canvas; drag the pointer to wipe it clear and it fogs back up when left alone.", where: "Bold group > Wipe the Glass." },
      { name: "Salt Storm and other Motion Studio concepts", what: "Whole-page canvas effects (salt grains forming the letters, steam glass, glass tide, ampersand tunnel, the linehouse and English Bay sequence) running in srcdoc iframes from a base64-embedded runner.", where: "ChatGPT group, e.g. Salt Storm, Linehouse and the Bay." },
      { name: "Pointer and input sketches", what: "Sketchbook demos react to the visitor: a click or tap sends a ring of light through the letters from that point, a stone skips along the baseline of 'sauna', a tide clock and time-of-day lighting run on simulated data, and 'Blow On It' and 'Sound' use the microphone only if the visitor allows it.", where: "Sketchbook group, e.g. Ripple Everywhere, Skipping Stone, Tide Clock." }
    ],
    changed: "Explores motion for the coming-soon lockup before the animated homepage went live on 2026-09-11 (commit 01bc8a2). The Motion Studio tier added on 2026-09-09 runs the same effect code the animated hero uses; four rejected concepts were deleted that day.",
    source: "sitedev/mockups/logo-animation/gallery.html"
  },
  {
    slug: "dev-waterfront-contact",
    title: "Waterfront contact options",
    when: "2026-09-14",
    summary: "Three designs for a personal contact form aimed at waterfront owners and operators, shown side by side with tabs: a signed note beside a four-field form, a dark founders-photo version, and a quiet invitation whose form opens on request.",
    href: "sitework/dev-waterfront-contact/index.html",
    shot: "sitework/shots/dev-waterfront-contact.jpg",
    interactive: [
      { name: "Option tabs", what: "Three buttons switch between the designs (one panel visible at a time) and keep the choice in the URL fragment (#letter, #photo, #quiet).", where: "Buttons at the top right: 01 A note to us, 02 Meet the founders, 03 A quiet invitation." },
      { name: "Validated forms", what: "Required name, email and message use native validation; a valid submission is stopped and an inline note confirms nothing was sent.", where: "Form on the right of each option." },
      { name: "Expandable form", what: "A details/summary disclosure opens the form only when the visitor asks for it.", where: "Option 03: 'Write a note to Cassidy & Rob'." }
    ],
    changed: "Made after the inspiration gallery went live on 2026-09-14. A minimal version (a short invitation with an expandable form inside the partners section) went live the same day; it is in the live homepage entry. Personal email links in the mockup are replaced here with the public hello@ address.",
    source: "sitedev/mockups/waterfront-contact-2026-09-14/index.html"
  },
  {
    slug: "dev-live-homepage",
    title: "Animated homepage (live release)",
    when: "2026-09-23",
    summary: "The published saltandsauna.ca homepage, release f5a3f79895605b2c: an animated line-art hero where an OpenStreetMap chart of Burrard Inlet draws itself and tilts down into the downtown Vancouver skyline, with steam rising from a hot ampersand, moving water and wildlife; then the introduction, a rotating gallery of floating saunas worldwide, values, founders and a waterfront enquiry form.",
    href: "sitework/dev-live-homepage/index.html",
    shot: "sitework/shots/dev-live-homepage.jpg",
    interactive: [
      { name: "Chart-to-skyline hero", what: "Canvas line art traces the inlet coastline from OSM data, then eases from a flat chart into a perspective view of the skyline. Drag up or down on the hero to scrub the tilt yourself. Runs in a same-origin srcdoc iframe driven by a shared line-art engine.", where: "Top of the page. Give it a few seconds, or drag vertically on the picture." },
      { name: "Hidden scene switcher", what: "Each click on the masthead ampersand swaps the hero to the next of five scenes (chart and skyline, above and below the waterline, cedar line, thermal weather, tidal knot), with the scene kept in the URL hash.", where: "Click the '&' in the 'salt & sauna' logo at the top left." },
      { name: "Wildlife", what: "Gulls, a harbour seal and orca pods appear on a seeded, randomised schedule that only counts time while the hero is on screen. Middle-click the water twice to call a seal, three times for orcas.", where: "The water in the hero, once the skyline view is showing." },
      { name: "Rotating inspiration gallery", what: "24 floating saunas worldwide in two featured cards and a five-card thumbnail strip. One card changes every 12 seconds with a cross-fade, pausing on hover, keyboard focus or when off screen. Pause, 'Change photograph' and arrow controls; each photo links to the operator.", where: "'The inspiration' section; controls under the strip." },
      { name: "Waterfront enquiry and signup forms", what: "An expandable enquiry form and an email signup, both with validation. The originals posted to PHP endpoints; here both stop and show an inline preview message.", where: "'Keep me posted' under the introduction; 'Let's talk about your waterfront' in the partners section." }
    ],
    changed: "Compared with the first animated homepage (promoted 2026-09-11): the inspiration gallery added and then made rotating (2026-09-14), the waterfront enquiry form added (2026-09-14), wildlife on by default, the hero changed to the Burrard Inlet chart that tilts into the skyline, and the scene controls folded into the masthead ampersand.",
    source: "sitedev/Site/index.html @ 642d665 + Site/landing-assets/f5a3f79895605b2c"
  },
  {
    slug: "dev-measured-skyline",
    title: "Measured skyline mockup",
    when: "2026-09-25 to 2026-09-28",
    summary: "An unpublished copy of the live homepage with the skyline redrawn from measured open data: OpenStreetMap buildings standing on NRCan ground elevation, rendered as line art in Blender from a real camera position and converted to 388 animated strokes. The orcas also became individuals.",
    href: "sitework/dev-measured-skyline/index.html",
    shot: "sitework/shots/dev-measured-skyline.jpg",
    interactive: [
      { name: "Measured skyline hero", what: "The same chart-to-view tilt as the live page, ending on a skyline where every mapped tower stands where it really is, at its mapped height. Drag vertically on the hero to scrub the tilt.", where: "Top of the page; compare it with the live homepage entry." },
      { name: "Individual orcas", what: "Each whale gets a stable identity from the pod seed (size, dorsal fin, saddle and eye patch, scars). Pods are 3 to 6 whales, calves swim beside the lead female, breaths roll head, fin then tail, and about half the pods send one whale up to look around (a spyhop).", where: "The water in the hero; middle-click it three times to call a pod, or add ?orcas=soon to the URL." },
      { name: "Scene switcher, gallery and forms", what: "Carried over unchanged from the live release: ampersand scene cycle, rotating gallery, enquiry and signup forms (preview messages only).", where: "Logo ampersand, 'The inspiration', 'Keep me posted', 'Waterfront partners'." }
    ],
    changed: "Two changes from the live release: the skyline strokes now come from the measured drawing instead of an AI interpretation of a 2017 photograph (388 strokes instead of 1,213; lower and flatter, as the real view is), with the credit changed to OSM and NRCan; and the orca code was rewritten for individual whales. Not published.",
    source: "sitedev/mockups/live-measured-skyline-2026-09-25/"
  }
];
