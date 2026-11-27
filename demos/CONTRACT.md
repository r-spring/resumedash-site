# Interactive demo contract

Each project on the portfolio page gets one interactive demo. A demo lives in its own folder,
`demos/<slug>/`, and is loaded into the project's detail panel under the heading "Try it".

## Files

- `demos/<slug>/demo.js` is the entry point: a classic script (not a module) wrapped in an IIFE.
- Anything else the demo needs (data, images, extra scripts) stays inside `demos/<slug>/`.
- Data goes in `.js` files that assign to one namespaced global (for example
  `window.RD_DATA_<slug> = {...}`), never in files read with `fetch()`: the page must also work
  when opened from disk (`file://`), where `fetch` of local files fails.
- Budget: at most 25 files and 3 MB per demo unless your brief says otherwise. Resize images
  (longest side 1400 px, JPEG quality about 80).

## Registering

```js
(function () {
  window.ResumeDash.registerDemo(RANK, {
    title: "Short name of what the visitor does",        // e.g. "Paint the light strip"
    blurb: "One or two plain sentences: what this shows and how it relates to the real project.",
    source: "repo/path/of/the/real/code/this/is/based/on",
    mount(container, ctx) {
      // Build the demo inside `container` (an empty <div>, 300 to 880 px wide).
      // ctx.base is the folder URL with trailing slash, e.g. "demos/led-console/".
      // Load extra scripts with ctx.loadScript("data.js") -> Promise.
      // Return a cleanup function that stops timers, animation frames, audio and listeners.
      return () => {};
    }
  });
})();
```

## Rules

1. Show the real mechanism. Port the project's real logic, data shapes and assets where you can,
   and name the source files in `source` and in a comment. Where the browser version is
   simplified, say so in `blurb`. Never present invented numbers as measurements, and label
   synthetic data as example data in the demo itself.
2. The visitor must be able to do something within five seconds and see a result: drag, paint,
   toggle, step, type. Open in a working state with sample content, not an empty shell. Add one
   line that points out what skill or technique they are looking at.
3. Private material stays out: no email addresses, account names, names of private people, real
   competitor or client business names, IP addresses, hostnames, network names, tokens or keys.
   Use generic or clearly fictional stand-ins.
4. Self-contained: no network requests, no CDN libraries unless your brief allows one, no
   `alert/confirm/prompt`, no downloads, no reliance on `localStorage`.
5. Styling: inject one `<style>` element (once) whose selectors all start with `.rd-<slug>`.
   Use the page's tokens so light and dark themes both work: `--bg`, `--surface`, `--surface-2`,
   `--ink`, `--ink-2`, `--ink-3`, `--line`, `--accent`, and `--c` (the project's colour).
   A canvas that must be dark (an LED strip, a projector image) may use fixed dark colours inside
   the canvas only. Fonts: inherit; `"Space Grotesk"` for headings and `"JetBrains Mono"` for
   code are already loaded.
6. Layout: works from 320 px to 880 px wide with no horizontal page scroll. Touch, mouse and
   keyboard all work; controls are real `<button>`/`<input>` elements with visible focus.
   Respect `prefers-reduced-motion` (no autoplaying motion; offer a Play button instead).
7. Performance: nothing runs after cleanup; animation pauses when the tab is hidden.
8. Only write inside your own folder. Do not edit `index.html`, other demos, or run git commands
   that change the ResumeDash repository (no add, commit, checkout, stash, push).

## Testing

`demos/harness.html?d=<slug>&rank=<rank>` loads one demo with the page's tokens. Add `&theme=dark`
for the dark theme. Test with the pre-installed Playwright (`require('playwright')`,
`chromium.launch()` with no options) against the `file://` URL. Do not start web servers.
Check at 1280 px and 390 px wide, light and dark: no console errors, no horizontal overflow,
and the interaction actually changes what is shown. Look at your own screenshots before finishing.
