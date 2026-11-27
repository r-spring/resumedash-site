/* AgentViz demo: the extension's real webview, running on a recorded synthetic session.
 *
 * What runs here, from the AgentViz repository:
 *   media/view.js   unmodified (vendor-view.js wraps it so its global goes to a private object)
 *   media/app.js    unmodified (vendor-app.js wraps it so `document`, `window` and `acquireVsCodeApi` are the ones below)
 *   media/style.css unmodified text (vendor-page.js); adapted at load time by adaptCss() below
 *   the body markup built by src/webview.js (vendor-page.js), scripts left out
 * What the page is fed: data.js, the messages the real host code (src/extension.js, src/sessions.js,
 * src/transcript.js, src/detail.js) posted while it followed a synthetic session as it was written to disk,
 * plus its answers to a details request for every recorded call. build/record.cjs made both.
 * The shim below stands in for VS Code's message channel: it replays the recorded messages and answers the page's
 * requests from the recording. Example data only: every title, path, ID, command and output is invented.
 */
(function () {
  "use strict";

  // The stylesheet runs in a shadow root, so a few selectors that assume a whole document are adapted.
  // Every change is listed here; nothing else in style.css is touched.
  function adaptCss(css) {
    return css
      // 1. `:root` holds the view's colour variables. In a shadow root it matches nothing, so they go on the view's root element.
      .replace(/^:root \{/m, ".av-body {")
      // 2. `body` (and body.vscode-light etc.) becomes the element that stands in for the webview's <body>.
      .replace(/(^|[\s,{}])body(?=[\s.{,])/gm, "$1.av-body")
      // 3. Width breakpoints follow the demo frame, not the browser window (the webview is as wide as its editor tab).
      .replace(/@media \(max-width: (\d+)px\)/g, "@container avframe (max-width: $1px)")
      // 4. The details panel is at most as wide as the frame it slides over, not the window.
      .replace("width: min(560px, 100vw)", "width: min(560px, 100%)")
      // 5. One added rule: on a phone the frame is narrower than the 360 px the extension is checked at, where the
      //    map's SVG (300 px intrinsic width) would otherwise widen its grid column past the frame.
      + "\n.workspace-grid > * { min-width: 0; }\n";
  }

  // Fixed text for the demo's own controls. VS Code theme variables the stylesheet reads are mapped to the
  // portfolio's tokens, so the view follows the page's light and dark themes.
  const OWN_CSS = `
:host { display: block; color: var(--ink); font-family: inherit;
  --vscode-editor-background: var(--bg); --vscode-editor-foreground: var(--ink);
  --vscode-descriptionForeground: var(--ink-2); --vscode-panel-border: var(--line);
  --vscode-sideBar-background: var(--surface); --vscode-focusBorder: var(--accent);
  --vscode-font-family: Inter, system-ui, -apple-system, "Segoe UI", sans-serif;
  --vscode-editor-font-family: "JetBrains Mono", ui-monospace, monospace; }
.av-body.vscode-light { --vscode-errorForeground: #b3261e; }
.av-body.vscode-dark { --vscode-errorForeground: #ff8994; }
.rd-bar { display: flex; flex-wrap: wrap; align-items: center; gap: 8px 10px; margin: 0 0 8px; }
.rd-bar button { font-family: inherit; font-size: 14px; font-weight: 500; line-height: 1; color: var(--ink); background: var(--surface-2); border: 1px solid var(--line);
  border-radius: 8px; padding: 9px 14px; min-height: 38px; cursor: pointer; }
.rd-bar button:hover { border-color: var(--c, var(--accent)); }
.rd-bar button:focus-visible, .rd-scrub input:focus-visible { outline: 2px solid var(--accent); outline-offset: 2px; }
.rd-bar button[aria-pressed="true"] { background: var(--c, var(--accent)); border-color: var(--c, var(--accent)); color: var(--surface); }
.rd-scrub { display: flex; align-items: center; gap: 8px; flex: 1 1 220px; min-width: 0; font-size: 13px; color: var(--ink-2); }
.rd-scrub input { flex: 1; min-width: 80px; accent-color: var(--c, var(--accent)); }
.rd-time { font-family: "JetBrains Mono", ui-monospace, monospace; font-size: 12px; white-space: nowrap; }
.rd-tag { display: inline-block; font-size: 11px; letter-spacing: .06em; text-transform: uppercase; border: 1px solid var(--line);
  border-radius: 999px; padding: 3px 9px; color: var(--ink-2); white-space: nowrap; }
.rd-note { margin: 0 0 10px; font-size: 13px; line-height: 1.5; color: var(--ink-2); }
.rd-note b { color: var(--ink); font-weight: 600; }
.rd-status { min-height: 18px; margin: 6px 0 0; font-size: 12px; color: var(--ink-2); }
.rd-frame { position: relative; contain: layout; container: avframe / inline-size; height: clamp(460px, 76vh, 760px); overflow: hidden;
  border: 1px solid var(--line); border-radius: 10px; background: var(--bg); }
.rd-scroll { height: 100%; overflow: auto; overscroll-behavior: contain; }
.av-body { min-height: 100%; }
`;

  // Every time in the recording is an epoch millisecond near the recorded session. The replay moves them so the
  // session's "now" is the browser's now, the way the live view always sees a session that is being written.
  function shifted(value, offset, low, high) {
    if (typeof value === "number") return value >= low && value <= high ? value + offset : value;
    if (Array.isArray(value)) return value.map(item => shifted(item, offset, low, high));
    if (value && typeof value === "object") {
      const out = {};
      for (const key of Object.keys(value)) out[key] = shifted(value[key], offset, low, high);
      return out;
    }
    return value;
  }

  const mmss = ms => { const s = Math.max(0, Math.round(ms / 1000)); return `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`; };

  window.ResumeDash.registerDemo(12, {
    title: "Watch an agent session draw itself",
    blurb: "The AgentViz extension's own webview code runs here on a made-up Claude Code session. Its messages were recorded from the extension's real host code reading synthetic transcripts as they grew, and are replayed in place of VS Code's message channel; the session-list filters are answered in the browser instead of by the host.",
    source: "agentviz: media/app.js, media/view.js, media/style.css, src/webview.js, src/extension.js, src/sessions.js, src/transcript.js, src/detail.js",
    mount(container, ctx) {
      let disposed = false;
      const cleanups = [];
      const loading = document.createElement("p");
      loading.textContent = "Loading the AgentViz view…";
      loading.style.cssText = "margin:0;color:var(--ink-2);font-size:14px";
      container.appendChild(loading);

      Promise.all(["data.js", "vendor-view.js", "vendor-app.js", "vendor-page.js"].map(file => ctx.loadScript(file)))
        .then(() => { if (!disposed) start(); })
        .catch(error => { if (!disposed) loading.textContent = "The demo could not load (" + error.message + ")."; });

      function start() {
        const data = window.RD_DATA_agentviz;
        const frames = data.frames;
        const low = data.start - 6 * 3600000;
        const high = data.start + 6 * 3600000;
        const first = frames[0].at;
        const last = frames[frames.length - 1].at;
        const mainId = frames[0].message.selectedId;
        const reduced = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

        // ---- Page structure: one host element with a shadow root ------------------------------------------------
        container.replaceChildren();
        const host = document.createElement("div");
        container.appendChild(host);
        const shadow = host.attachShadow({ mode: "open" });
        const style = document.createElement("style");
        style.textContent = OWN_CSS + "\n/* media/style.css, adapted as listed in demo.js */\n" + adaptCss(window.RD_AGENTVIZ_CSS);
        shadow.appendChild(style);

        const note = document.createElement("p");
        note.className = "rd-note";
        note.innerHTML = "<b>Technique:</b> the extension's real webview scripts and stylesheet in a shadow root, with VS Code's message channel replaced by a recording of its real host code. Click a station, a lane, a file, a bar or a recent row to open the details panel.";
        const bar = document.createElement("div");
        bar.className = "rd-bar";
        bar.innerHTML = `<button type="button" class="rd-play" aria-pressed="false">Play</button><button type="button" class="rd-restart">Restart</button>
          <label class="rd-scrub"><span>Session time</span><input type="range" min="0" max="${frames.length - 1}" step="1" value="0" aria-label="Session time in the replay"><span class="rd-time" aria-hidden="true"></span></label>
          <span class="rd-tag">Synthetic example data</span>`;
        const frame = document.createElement("div");
        frame.className = "rd-frame";
        const scroll = document.createElement("div");
        scroll.className = "rd-scroll";
        const body = document.createElement("div");
        body.className = "av-body";
        body.innerHTML = window.RD_AGENTVIZ_MARKUP;
        scroll.appendChild(body);
        frame.appendChild(scroll);
        const status = document.createElement("p");
        status.className = "rd-status";
        status.setAttribute("role", "status");
        shadow.append(note, bar, frame, status);

        const playButton = bar.querySelector(".rd-play");
        const restartButton = bar.querySelector(".rd-restart");
        const scrub = bar.querySelector("input");
        const timeLabel = bar.querySelector(".rd-time");

        // ---- Theme: VS Code marks the webview body with vscode-light or vscode-dark -----------------------------
        function applyTheme() {
          const probe = getComputedStyle(host).color; // the page's --ink
          const parts = (probe.match(/\d+(\.\d+)?/g) || [0, 0, 0]).map(Number);
          const light = (parts[0] * 299 + parts[1] * 587 + parts[2] * 114) / 1000 < 128;
          body.classList.toggle("vscode-light", light);
          body.classList.toggle("vscode-dark", !light);
        }
        applyTheme();
        const observer = new MutationObserver(applyTheme);
        observer.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme", "class"] });
        cleanups.push(() => observer.disconnect());
        const scheme = window.matchMedia ? window.matchMedia("(prefers-color-scheme: dark)") : null;
        if (scheme && scheme.addEventListener) { scheme.addEventListener("change", applyTheme); cleanups.push(() => scheme.removeEventListener("change", applyTheme)); }

        // ---- The message channel shim ----------------------------------------------------------------------------
        let virtualNow = reduced ? last : first;  // the session's clock
        let offset = Date.now() - virtualNow;     // session time + offset = browser time
        let following = mainId;                   // the main session, or one of the recorded subagent transcripts
        let query = { seq: 0, workspaceKey: "", name: "", id: "" };
        let ready = false;
        let saved;
        const listeners = [];
        const timers = new Set();
        const later = (fn, ms) => { const id = setTimeout(() => { timers.delete(id); if (!disposed) fn(); }, ms); timers.add(id); };

        const frameAt = time => { let index = 0; while (index + 1 < frames.length && frames[index + 1].at <= time) index++; return index; };
        let view = null;  // the AgentViz object media/view.js exports
        const filtered = sessions => view.filterSessions(sessions, query);

        function deliver(message) {
          const event = { data: message };
          for (const listener of listeners.slice()) listener(event);
        }
        // One host message: what the host posted at this point of the session, answering the page's current filters.
        function post() {
          if (!ready || disposed) return;
          const recorded = following === mainId ? frames[frameAt(virtualNow)].message : data.others[following].message;
          const message = shifted(recorded, offset, low, high);
          const matches = filtered(message.sessions);
          message.sessions = matches;
          message.lookup = { ...message.lookup, seq: query.seq, matched: matches.length };
          deliver(message);
        }
        function answerDetail(request) {
          const answers = following === mainId ? data.details : data.others[following].details;
          const found = answers[request.lane + "|" + request.id];
          const detail = found ? shifted(found, offset, low, high) : { ok: false, reason: "not-found" };
          // A short wait, as the host reads the transcript from disk; the page shows "Reading the transcript…" meanwhile.
          later(() => deliver({ type: "detail", requestId: request.requestId, detail }), 160);
        }
        const vscodeApi = {
          postMessage(message) {
            if (disposed || !message || typeof message !== "object") return;
            if (message.type === "ready") {
              ready = true;
              const q = message.query || {};
              query = { seq: q.seq || 0, workspaceKey: q.workspaceKey || "", name: q.name || "", id: q.id || "" };
              later(post, 0);
            } else if (message.type === "query") {
              query = { seq: message.seq || 0, workspaceKey: message.workspaceKey || "", name: message.name || "", id: message.id || "" };
              later(post, 60);
            } else if (message.type === "refresh") later(post, 60);
            else if (message.type === "settings") say("Settings opens VS Code's Settings editor on AgentViz's options (source folders, scope). There is no settings editor in this browser demo.");
            else if (message.type === "select") {
              if (message.id === mainId) { following = mainId; say("Following the main session again. Press Play to continue the replay."); }
              else if (data.others[message.id]) {
                pause();
                following = message.id;
                virtualNow = last;
                say("Following a subagent transcript on its own, as recorded at the end of the session. Choose the main session or press Restart to replay.");
              }
              later(post, 60);
            } else if (message.type === "detail") answerDetail(message);
          },
          getState: () => saved,
          setState: value => { saved = value; }
        };

        // The `document` and `window` app.js sees: the same calls, bound to this shadow root and this channel.
        const fakeDocument = {
          getElementById: id => shadow.getElementById(id),
          createElement: (...args) => document.createElement(...args),
          createRange: () => document.createRange(),
          execCommand: (...args) => document.execCommand(...args),
          get activeElement() { return shadow.activeElement; },
          body,
          addEventListener: (type, fn, options) => { shadow.addEventListener(type, fn, options); cleanups.push(() => shadow.removeEventListener(type, fn, options)); }
        };
        const fakeWindow = {
          addEventListener: (type, fn) => { if (type === "message") listeners.push(fn); },
          getSelection: () => window.getSelection()
        };

        // ---- Run the extension's view ----------------------------------------------------------------------------
        const scope = {};
        window.RD_AGENTVIZ_VIEW(scope);
        view = scope.AgentViz;
        window.RD_AGENTVIZ_APP(fakeDocument, fakeWindow, () => vscodeApi, view, window.CSS, navigator);

        // ---- Replay controls -------------------------------------------------------------------------------------
        const FRAME_MS = 900;
        let playing = false;
        let ticker = null;
        function say(text) { status.textContent = text; }
        function showClock() {
          const index = frameAt(virtualNow);
          scrub.value = String(index);
          timeLabel.textContent = `${mmss(frames[index].at - data.start)} / ${mmss(last - data.start)}`;
          scrub.setAttribute("aria-valuetext", `${mmss(frames[index].at - data.start)} of ${mmss(last - data.start)}`);
        }
        function tick() {
          if (virtualNow >= last) { pause(); say("Replay finished: both turns are complete. Restart to watch it again, or click anything in the view."); return; }
          virtualNow = Math.min(last, virtualNow + data.step);
          offset = Date.now() - virtualNow;
          showClock();
          post();
        }
        function play() {
          if (playing) return;
          if (following !== mainId) following = mainId;
          if (virtualNow >= last) { virtualNow = first; offset = Date.now() - virtualNow; post(); }
          playing = true;
          playButton.textContent = "Pause";
          playButton.setAttribute("aria-pressed", "true");
          say("");
          showClock();
          ticker = setInterval(tick, FRAME_MS);
        }
        function pause() {
          playing = false;
          if (ticker) { clearInterval(ticker); ticker = null; }
          playButton.textContent = "Play";
          playButton.setAttribute("aria-pressed", "false");
        }
        playButton.addEventListener("click", () => { if (playing) pause(); else play(); });
        restartButton.addEventListener("click", () => {
          following = mainId;
          virtualNow = first;
          offset = Date.now() - virtualNow;
          showClock();
          post();
          if (!playing) play();
        });
        scrub.addEventListener("input", () => {
          following = mainId;
          virtualNow = frames[Number(scrub.value)].at;
          offset = Date.now() - virtualNow;
          showClock();
          post();
        });
        // Nothing runs while the tab is hidden.
        let resume = false;
        const visibility = () => {
          if (document.hidden) { resume = playing; pause(); }
          else if (resume) { resume = false; play(); }
        };
        document.addEventListener("visibilitychange", visibility);
        cleanups.push(() => document.removeEventListener("visibilitychange", visibility));
        cleanups.push(() => { pause(); for (const id of timers) clearTimeout(id); timers.clear(); listeners.length = 0; });

        showClock();
        if (reduced) say("Showing the end of the session. Press Play to replay it.");
        else play();
      }

      return () => {
        disposed = true;
        for (const fn of cleanups.splice(0)) { try { fn(); } catch (e) { /* already gone */ } }
        container.replaceChildren();
      };
    }
  });
})();
