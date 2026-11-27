/* Entomatical demo: a browser copy of the extension's board webview with simulated agent sessions.
   Ported from the public repo (agentboard-public, from when it was called AgentBoard):
   - media/board.css   status palette, card stripes, chips, buttons, columns (scoped into a shadow root, VS Code variables mapped to the page tokens)
   - media/board.js    COLUMNS, card() layout (title dot, chips, doing line, prompts, reply, actions), column ordering, tokensShort, ago, Quiet/Repeating chips
   - media/card-terminal.js   the in-card terminal header ("Terminal" / "Live" / "Exited")
   - src/board.ts      makeWorktree (.agentboard/wt/<id>, branch task/<id>, a subtask branches from its parent's branch), finish(merge | discard), REPEAT_FROM
   - src/git.ts        the git commands addWorktree, mergeTask and discardWorktree run
   The sessions, tokens and timings are simulated; no git or model runs in the browser. */
(function () {
  "use strict";
  var SLUG = "entomatical";

  var CSS = [
    /* Page tokens -> the VS Code theme variables board.css reads. */
    ":host { display: block; --vscode-foreground: var(--ink, #1b1d22); --vscode-descriptionForeground: var(--ink-3, #7a808b);",
    "  --vscode-widget-border: var(--line, #e1ddd2); --vscode-editorWidget-background: var(--surface, #fff);",
    "  --vscode-button-background: var(--c, var(--accent, #6a4fb5)); --vscode-button-foreground: var(--surface, #fff);",
    "  --vscode-button-hoverBackground: color-mix(in srgb, var(--c, #6a4fb5) 85%, var(--ink, #000));",
    "  --vscode-button-secondaryBackground: var(--surface-2, #efece4); --vscode-button-secondaryForeground: var(--ink, #1b1d22);",
    "  --vscode-button-secondaryHoverBackground: color-mix(in srgb, var(--surface-2, #efece4) 80%, var(--ink, #000));",
    "  --vscode-errorForeground: color-mix(in srgb, #e5484d 75%, var(--ink, #000));",
    "  --vscode-focusBorder: var(--accent, #c2542d); --vscode-textLink-foreground: var(--c, #6a4fb5);",
    "  --vscode-input-background: var(--bg, #f6f4ef); --vscode-input-foreground: var(--ink, #1b1d22); --vscode-input-border: var(--line, #e1ddd2);",
    "  --vscode-editorWarning-foreground: color-mix(in srgb, #d18616 72%, var(--ink, #000));",
    "  --vscode-testing-iconPassed: color-mix(in srgb, #2ea043 75%, var(--ink, #000));",
    "  --vscode-terminal-background: color-mix(in srgb, var(--bg, #f6f4ef) 70%, var(--ink, #000) 4%);",
    "}",
    ".ab {",
    /* board.css tokens and status palette. Mixed with --ink so each colour stays readable on light and dark pages. */
    "  --s1: 4px; --s2: 8px; --s3: 12px; --s4: 16px; --fs-small: 11px; --fs-title: 13.5px;",
    "  --text: var(--vscode-foreground); --text-muted: var(--vscode-descriptionForeground);",
    "  --line: var(--vscode-widget-border); --surface: var(--vscode-editorWidget-background); --radius: 4px;",
    "  --status-queued: var(--vscode-descriptionForeground);",
    "  --status-running: color-mix(in srgb, #3794ff 80%, var(--ink, #000));",
    "  --status-needs-input: color-mix(in srgb, #d18616 72%, var(--ink, #000));",
    "  --status-review: color-mix(in srgb, #3fa63a 78%, var(--ink, #000));",
    "  --status-done: var(--vscode-descriptionForeground);",
    "  --claude-color: color-mix(in srgb, #d97757 78%, var(--ink, #000)); --codex-color: color-mix(in srgb, #9a6fe0 78%, var(--ink, #000));",
    "  --grok-color: var(--ink-2, #4a4f59); --antigravity-color: color-mix(in srgb, #2f9e8f 78%, var(--ink, #000));",
    "  font-size: 13.5px; line-height: 1.45; color: var(--text); min-width: 0; }",
    ".ab *, .ab *::before { box-sizing: border-box; }",
    ".ab input, .ab textarea, .ab select { width: 100%; margin-bottom: var(--s1); padding: 5px 6px; border-radius: 3px;",
    "  color: var(--vscode-input-foreground); background: var(--vscode-input-background); border: 1px solid var(--vscode-input-border); font: inherit; }",
    ".ab select { width: auto; flex: 1 1 160px; min-width: 0; }",
    ".ab textarea { resize: vertical; min-height: 3em; }",
    ".ab input:focus-visible, .ab textarea:focus-visible, .ab select:focus-visible { outline: 2px solid var(--vscode-focusBorder); outline-offset: 1px; }",
    /* Buttons by weight (board.css): secondary default, .primary is the next thing to do, .danger ends something. */
    ".ab button { color: var(--vscode-button-secondaryForeground); background: var(--vscode-button-secondaryBackground);",
    "  border: 1px solid transparent; border-radius: 2px; padding: 3px var(--s2); cursor: pointer; font: inherit; min-height: 28px; }",
    ".ab button:hover { background: var(--vscode-button-secondaryHoverBackground); }",
    ".ab button.primary { color: var(--vscode-button-foreground); background: var(--vscode-button-background); }",
    ".ab button.primary:hover { background: var(--vscode-button-hoverBackground); }",
    ".ab button.danger { color: var(--vscode-errorForeground); background: transparent; border-color: var(--vscode-errorForeground); }",
    ".ab button:disabled { opacity: .6; cursor: default; }",
    ".ab button:focus-visible, .ab summary:focus-visible { outline: 2px solid var(--vscode-focusBorder); outline-offset: 2px; }",
    ".ab .row { display: flex; flex-wrap: wrap; gap: var(--s1); align-items: center; }",
    ".ab .muted { color: var(--text-muted); font-size: .9em; margin-bottom: var(--s1); }",
    /* Demo frame */
    ".ab .lead { margin: 0 0 var(--s2); color: var(--ink-2, #4a4f59); font-size: 14px; }",
    ".ab .lead b { color: var(--text); }",
    ".ab .toolbar { display: flex; flex-wrap: wrap; gap: var(--s2); align-items: center; margin-bottom: var(--s3); }",
    ".ab .sample { font-size: var(--fs-small); color: var(--text-muted); border: 1px dashed var(--line); border-radius: 999px; padding: 1px 8px; }",
    ".ab .layout { display: grid; grid-template-columns: minmax(0, 1fr); grid-template-areas: 'form' 'git' 'cols'; gap: var(--s3); }",
    ".ab .form { grid-area: form; min-width: 0; border: 1px solid var(--line); border-radius: 6px; padding: var(--s2); background: var(--surface); }",
    ".ab .columns { grid-area: cols; }",
    ".ab .git { grid-area: git; min-width: 0; }",
    "@container abl (min-width: 660px) { .ab .layout { grid-template-columns: minmax(0, 1fr) 232px; grid-template-areas: 'form git' 'cols git'; align-items: start; } }",
    ".ab .layout-wrap { container: abl / inline-size; }",
    /* Columns (board.css) */
    ".ab .columns { display: flex; flex-wrap: wrap; align-items: flex-start; gap: var(--s2); min-width: 0; }",
    ".ab .column { flex: 1 1 220px; min-width: 0; }",
    ".ab .column.empty { flex: 0 0 auto; }",
    ".ab .column.empty h3 { color: var(--text-muted); }",
    "@container abl (max-width: 400px) { .ab .column:not(.empty) { flex-basis: 100%; } }",
    ".ab h3 { font-size: var(--fs-small); text-transform: uppercase; letter-spacing: .04em; margin: var(--s2) 0 var(--s1); color: var(--text-muted); font-weight: 600; font-family: inherit; }",
    ".ab h3[data-status='needs-input']:not([data-count='0']) { color: var(--status-needs-input); }",
    ".ab details.column > summary { list-style: none; cursor: pointer; }",
    ".ab details.column > summary::-webkit-details-marker { display: none; }",
    ".ab details.column > summary h3 { display: inline-block; }",
    /* Cards: a 3 px stripe in the status colour on the left, a 2 px edge in the provider colour on top. */
    ".ab .card { position: relative; padding: var(--s2); margin-bottom: var(--s2); border-radius: var(--radius); background: var(--surface);",
    "  border: 1px solid var(--line); border-left: 3px solid var(--status-queued); overflow: hidden; }",
    ".ab .card::before { content: ''; position: absolute; top: 0; left: 0; right: 0; height: 2px; background: var(--claude-color); }",
    ".ab .card[data-provider='codex']::before { background: var(--codex-color); }",
    ".ab .card[data-provider='grok']::before { background: var(--grok-color); }",
    ".ab .card[data-provider='antigravity']::before { background: var(--antigravity-color); }",
    ".ab .card[data-status='running'] { border-left-color: var(--status-running); }",
    ".ab .card[data-status='needs-input'] { border-left-color: var(--status-needs-input); background: color-mix(in srgb, var(--status-needs-input) 8%, var(--surface)); }",
    ".ab .card[data-status='needs-input'] .title { color: var(--status-needs-input); }",
    ".ab .card[data-status='review'] { border-left-color: var(--status-review); }",
    ".ab .card[data-status='done'] { border-left-color: var(--status-done); }",
    ".ab .card[data-status='done'] .title { color: var(--text-muted); font-weight: 500; }",
    ".ab .card.child { margin-left: var(--s3); }",
    ".ab .card.fresh { animation: abIn .5s ease-out; }",
    "@keyframes abIn { from { opacity: 0; transform: translateY(-4px); } }",
    ".ab .title { font-weight: 600; font-size: var(--fs-title); margin: 2px 0; overflow-wrap: anywhere; }",
    ".ab .dot { display: inline-block; width: 8px; height: 8px; border-radius: 50%; margin-right: 6px; border: 1px solid var(--text-muted); vertical-align: 1px; }",
    ".ab .dot.live { background: var(--status-running); border-color: transparent; animation: abBreathe 2s ease-in-out infinite; }",
    ".ab .card[data-status='needs-input'] .dot.live { background: var(--status-needs-input); animation: none; }",
    "@keyframes abBreathe { 0%, 100% { opacity: 1; } 50% { opacity: .45; } }",
    ".ab .card > details > summary { cursor: pointer; margin-block: var(--s1); color: var(--text-muted); font-size: .9em; }",
    ".ab .meta { color: var(--text-muted); overflow-wrap: anywhere; }",
    ".ab .cost { font-size: .9em; font-variant-numeric: tabular-nums; }",
    ".ab .completion { margin: 2px 0 6px; padding-left: 6px; border-left: 2px solid var(--vscode-textLink-foreground); overflow-wrap: anywhere; font-size: .9em; }",
    ".ab .completion .met { color: var(--vscode-testing-iconPassed); }",
    ".ab .prompt { white-space: pre-wrap; overflow-wrap: anywhere; margin: var(--s1) 0; padding-left: 6px; border-left: 2px solid var(--vscode-textLink-foreground); font-size: .92em; }",
    ".ab .prompt-n { color: var(--text-muted); }",
    ".ab .reply { margin: 2px 0 6px; overflow-wrap: anywhere; border-left: 2px solid var(--text-muted); padding-left: 6px; }",
    ".ab .waiting { margin: 2px 0 6px; font-size: .9em; color: var(--vscode-editorWarning-foreground); overflow-wrap: anywhere; }",
    ".ab .doing { margin: 2px 0 4px; font-size: .9em; color: var(--text-muted); overflow-wrap: anywhere; font-variant-numeric: tabular-nums; }",
    ".ab .chips { display: flex; flex-wrap: wrap; gap: var(--s1); margin: 2px 0 4px; }",
    ".ab .chip { font-size: var(--fs-small); color: var(--text-muted); border: 1px solid var(--line); border-radius: 999px; padding: 0 7px; line-height: 16px; white-space: nowrap; max-width: 100%; overflow: hidden; text-overflow: ellipsis; }",
    ".ab .chip.asks, .ab .chip.repeating, .ab .chip.quiet.late { color: var(--status-needs-input); border-color: var(--status-needs-input); }",
    ".ab .chip.branch { font-family: 'JetBrains Mono', ui-monospace, monospace; color: var(--text); }",
    ".ab .provider.claude { color: var(--claude-color); } .ab .provider.codex { color: var(--codex-color); }",
    ".ab .provider.grok { color: var(--grok-color); } .ab .provider.antigravity { color: var(--antigravity-color); }",
    /* The card terminal (card-terminal.js markup) */
    ".ab .card-terminal { margin: var(--s2) 0; min-width: 0; border: 1px solid var(--line); background: var(--vscode-terminal-background); border-radius: 3px; }",
    ".ab .card-terminal-header { display: flex; justify-content: space-between; gap: var(--s1); padding: 3px 6px; font-size: .85em; border-bottom: 1px solid var(--line); }",
    ".ab .card-terminal-screen { height: 92px; overflow: auto; padding: 4px 6px; font: 11.5px/1.5 'JetBrains Mono', ui-monospace, monospace; white-space: pre-wrap; overflow-wrap: anywhere; }",
    ".ab .card-terminal-screen .tl-tool { color: var(--status-running); }",
    ".ab .card-terminal-screen .tl-note { color: var(--text-muted); }",
    /* The More menu (the real board opens VS Code's context menu here) */
    ".ab .menu { display: flex; flex-direction: column; gap: 2px; margin-top: var(--s1); padding: var(--s1); border: 1px solid var(--line); border-radius: var(--radius); background: var(--surface); }",
    ".ab .menu button { text-align: left; background: transparent; }",
    ".ab .menu button:hover { background: var(--vscode-button-secondaryBackground); }",
    /* Git strip */
    ".ab .git { border: 1px solid var(--line); border-radius: 6px; padding: var(--s2); background: var(--surface); font-size: 12.5px; }",
    ".ab .git h4 { margin: 0 0 2px; font: 600 13px 'Space Grotesk', inherit; }",
    ".ab .git h5 { margin: var(--s2) 0 2px; font-size: var(--fs-small); text-transform: uppercase; letter-spacing: .04em; color: var(--text-muted); font-weight: 600; }",
    ".ab .mono { font-family: 'JetBrains Mono', ui-monospace, monospace; }",
    ".ab .wt { padding: 3px 0 3px 6px; border-left: 2px solid var(--line); margin: 3px 0; overflow-wrap: anywhere; }",
    ".ab .wt.main { border-left-color: var(--text-muted); }",
    ".ab .wt.new { border-left-color: var(--status-review); background: color-mix(in srgb, var(--status-review) 10%, transparent); }",
    ".ab .wt .path { font-size: 11.5px; }",
    ".ab .wt .br { font-size: 11.5px; color: var(--text-muted); }",
    ".ab .wt .who { font-size: 11px; color: var(--text-muted); }",
    ".ab .log { margin: 0; padding: 0; list-style: none; font-size: 11px; }",
    ".ab .log li { padding: 2px 0; border-top: 1px dashed var(--line); overflow-wrap: anywhere; color: var(--text-muted); }",
    ".ab .log li:first-child { color: var(--text); }",
    ".ab .log .why { display: block; font-family: inherit; font-size: 10.5px; color: var(--text-muted); }",
    ".ab .stat { font-variant-numeric: tabular-nums; }",
    ".ab .sr { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; }",
    "@media (prefers-reduced-motion: reduce) { .ab .dot.live { animation: none; } .ab .card.fresh { animation: none; } }"
  ].join("\n");

  // media/board.js: the five columns and their labels.
  var COLUMNS = [["queued", "Queued"], ["running", "Running"], ["needs-input", "Needs input"], ["review", "Review"], ["done", "Done"]];
  var PROVIDERS = { claude: "Claude Code", codex: "Codex", grok: "Grok", antigravity: "Antigravity" };
  var SHORT = { claude: "Claude", codex: "Codex", grok: "Grok", antigravity: "Antigravity" };
  // The account menu groups accounts by provider, as board.js does (real accounts are e-mail addresses; these are stand-ins).
  var ACCOUNTS = [
    ["claude", "Account A", "Opus"], ["claude", "Account B", "Sonnet"],
    ["codex", "Account C", "default model"], ["grok", "Account D", "default model"], ["antigravity", "Account E", "Opus"]
  ];
  var REPEAT_FROM = 5; // src/board.ts: from this many identical tool calls in a row the card shows Repeating

  // media/board.js tokensShort and ago
  function tokensShort(x) { return x >= 999950 ? Math.round(x / 1e5) / 10 + "M" : x >= 1000 ? Math.round(x / 100) / 10 + "k" : String(Math.round(x)); }
  function ago(ms) { var m = Math.round((Date.now() - ms) / 60000); return m < 1 ? "just now" : m < 60 ? m + " min ago" : Math.round(m / 60) + " h ago"; }
  function clock(ms) { return new Date(ms).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }); }
  function el(tag, props) {
    var e = document.createElement(tag), kids = Array.prototype.slice.call(arguments, 2);
    if (props) for (var k in props) {
      if (k === "dataset") for (var d in props.dataset) e.dataset[d] = props.dataset[d];
      else if (k.indexOf("aria-") === 0) e.setAttribute(k, props[k]);
      else e[k] = props[k];
    }
    (function add(list) { list.forEach(function (c) { if (Array.isArray(c)) add(c); else if (c != null && c !== false) e.append(c); }); })(kids);
    return e;
  }
  function hexId() { var a = new Uint8Array(3); (window.crypto || {}).getRandomValues ? crypto.getRandomValues(a) : a.forEach(function (_, i) { a[i] = Math.random() * 256; }); return Array.prototype.map.call(a, function (b) { return ("0" + b.toString(16)).slice(-2); }).join(""); }

  // Simulated sessions: each step is one tool call the session makes, with the tokens that turn adds.
  function S(tool, arg, tokens) { return { tool: tool, arg: arg, tokens: tokens }; }
  function scriptFor(prompt) {
    var words = (prompt.toLowerCase().match(/[a-z][a-z0-9]{3,}/g) || ["task"]).filter(function (w) { return ["the", "with", "that", "this", "from", "into", "make", "add", "should"].indexOf(w) < 0; });
    var key = words.sort(function (a, b) { return b.length - a.length; })[0] || "task";
    var file = "src/" + key.slice(0, 18) + ".ts";
    return [S("Read", "README.md", 1840), S("Grep", '"' + key.slice(0, 18) + '"', 960), S("Read", file, 2410), S("Edit", file, 3120),
      S("Edit", file.replace(".ts", ".test.ts"), 2260), S("Bash", "npm test", 1630), S("Bash", 'git commit -am "' + key.slice(0, 18) + '"', 420)];
  }
  function followUpScript() { return [S("Read", "the last test output", 1210), S("Edit", "as you answered", 2380), S("Bash", "npm test", 1490), S("Bash", "git commit -am \"follow-up\"", 380)]; }
  var QUESTIONS = ["Should the new option be on by default, or opt-in behind a setting?", "I found two callers that rely on the old behaviour. Change both, or keep a compatibility path?", "Which should win when both values are set: the flag or the config file?"];
  var PERMISSIONS = ["Allow Bash: npm run e2e?", "Allow Bash: npm install --save-dev vitest?", "Allow Write: .github/workflows/ci.yml?"];

  function mount(container) {
    var host = el("div", { className: "rd-" + SLUG });
    container.appendChild(host);
    var root = host.attachShadow({ mode: "open" });
    root.appendChild(el("style", { textContent: CSS }));
    var reduced = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;

    var now = Date.now(), MIN = 60000;
    var playing = !reduced, visitorCount = 0, doneOpen = false, parentId = "", menuOpen = "", flash = {};
    var detailOpen = new Set(), drafts = new Map(), freshIds = new Set();
    var log = [], merges = [];
    var tasks = [];

    function task(o) {
      var t = Object.assign({ status: "queued", tokens: 0, lines: [], prompts: [], steps: [], pace: 1, tick: 0, createdAt: now, updatedAt: now }, o);
      t.prompts = t.prompts.length ? t.prompts : [{ text: t.prompt }];
      tasks.push(t);
      return t;
    }
    function line(t, s) { t.lines.push(s); if (t.lines.length > 40) t.lines.shift(); }

    // Example board (example data): four cards in different states, one with a queued subtask.
    var a = task({ id: "3fa2c1", title: "Add retry with backoff to the upload client", prompt: "Retry failed uploads three times with exponential backoff and jitter; keep the public API unchanged.",
      provider: "claude", account: "Account A", model: "Opus", status: "running", createdAt: now - 6 * MIN, updatedAt: now - 10000,
      worktree: ".agentboard/wt/3fa2c1", branch: "task/3fa2c1", base: "main", tokens: 41200, ending: "needs", permission: "Allow Bash: npm run e2e?",
      steps: [S("Read", "src/upload/client.ts", 2310), S("Grep", '"fetch("', 880), S("Edit", "src/upload/client.ts", 3420), S("Bash", "npm test", 1710)]
        .concat([1, 2, 3, 4, 5].map(function () { return S("Read", "test-results/upload.log", 640); }))
        .concat([S("Edit", "src/upload/retry.ts", 2950)]) });
    ["Read src/upload/index.ts", "Grep \"uploadChunk\"", "Read src/upload/chunk.ts"].forEach(function (s) { line(a, { tool: s.split(" ")[0], arg: s.slice(s.indexOf(" ") + 1) }); });
    a.doing = { text: "Read src/upload/chunk.ts", at: now - 10000 };
    task({ id: "9b07de", title: "Unit tests for the retry backoff", prompt: "Cover the backoff timings and the give-up path with fake timers.", parentId: "3fa2c1",
      provider: "claude", account: "Account B", model: "Sonnet", status: "queued", createdAt: now - 2 * MIN, updatedAt: now - 2 * MIN });
    task({ id: "c41e88", title: "Fix the flaky date test", prompt: "test/format-date.test.ts fails about one run in ten. Find why and fix it.",
      provider: "codex", account: "Account C", model: "default model", status: "review", asks: true, createdAt: now - 19 * MIN, updatedAt: now - 3 * MIN,
      worktree: ".agentboard/wt/c41e88", branch: "task/c41e88", base: "main", tokens: 58300,
      reply: "The test reads the local clock, so it fails across midnight in some time zones. Should I pin the test to UTC, or inject a clock into formatDate?" });
    task({ id: "5d2a90", title: "Write help text for the CLI flags", prompt: "Every flag in src/cli.ts gets a one-line description in --help, and the README table matches.",
      provider: "grok", account: "Account D", model: "default model", status: "review", createdAt: now - 31 * MIN, updatedAt: now - 8 * MIN,
      worktree: ".agentboard/wt/5d2a90", branch: "task/5d2a90", base: "main", tokens: 23900, checks: "npm test · npm run lint",
      reply: "Added descriptions for all 14 flags and regenerated the README table. Tests and lint pass." });
    var q = task({ id: "e7f314", title: "Profile startup time", prompt: "Find what makes the first activation slow and propose the two biggest wins.",
      provider: "antigravity", account: "Account E", model: "Opus", status: "running", createdAt: now - 26 * MIN, updatedAt: now - 12 * MIN,
      worktree: ".agentboard/wt/e7f314", branch: "task/e7f314", base: "main", tokens: 33700, quietFor: 12, wakeIn: 22, ending: "review",
      steps: [S("Read", "profile/activation.cpuprofile", 4100), S("Edit", "src/extension.ts", 2650), S("Bash", "npm run bench", 1380), S("Bash", "git commit -am \"lazy-load the speech module\"", 360)] });
    ["Read src/extension.ts", "Bash node --cpu-prof out/extension.js"].forEach(function (s) { line(q, { tool: s.split(" ")[0], arg: s.slice(s.indexOf(" ") + 1) }); });
    q.doing = { text: "Bash node --cpu-prof out/extension.js", at: now - 12 * MIN };
    log = [
      { cmd: "git worktree add -b task/3fa2c1 .agentboard/wt/3fa2c1 HEAD", why: "Start: card 3fa2c1" },
      { cmd: "git worktree add -b task/c41e88 .agentboard/wt/c41e88 HEAD", why: "Start: card c41e88" },
      { cmd: "git worktree add -b task/e7f314 .agentboard/wt/e7f314 HEAD", why: "Start: card e7f314" },
      { cmd: "git worktree add -b task/5d2a90 .agentboard/wt/5d2a90 HEAD", why: "Start: card 5d2a90" }
    ];
    tasks.forEach(function (t) { if (t.asks) drafts.set(t.id, ""); });
    function git(cmd, why) { log.unshift({ cmd: cmd, why: why }); if (log.length > 9) log.pop(); }
    function get(id) { return tasks.find(function (t) { return t.id === id; }); }
    function live(t) { return t.status === "running" || t.status === "needs-input"; }

    /* ---------- lifecycle (src/board.ts makeWorktree / finish, src/git.ts) ---------- */
    function start(t) {
      if (!t.worktree) {
        var parent = get(t.parentId);
        if (parent && !parent.worktree && parent.status !== "done") start(parent); // a parent not started yet gets its worktree first
        var base = parent && parent.branch ? parent.branch : "HEAD";
        t.worktree = ".agentboard/wt/" + t.id; t.branch = "task/" + t.id; t.base = base === "HEAD" ? "main" : base;
        git("git worktree add -b " + t.branch + " " + t.worktree + " " + base, "Start: card " + t.id + (base !== "HEAD" ? " (a subtask branches from its parent)" : ""));
        flash[t.id] = 4;
      }
      t.status = "running"; t.asks = false; t.reply = ""; t.permission = t.permission || null; t.interrupted = false; t.quietFor = 0;
      if (!t.steps.length) t.steps = scriptFor(t.prompt);
      t.updatedAt = Date.now(); t.doing = { text: "starting " + PROVIDERS[t.provider] + " in " + t.worktree, at: Date.now() };
      if (flash[t.id] === 4) line(t, { note: "$ cd " + t.worktree + " && " + (t.provider === "claude" ? "claude" : t.provider === "codex" ? "codex" : t.provider === "grok" ? "grok" : "agy") });
    }
    function repeating(t) { // src/board.ts repeating(): the run of identical calls that ends the current prompt
      var n = 0, last = null, tool = "";
      t.lines.forEach(function (l) { if (!l.tool) return; var h = l.tool + " " + l.arg; if (h === last) n++; else { last = h; tool = l.tool; n = 1; } });
      return n >= REPEAT_FROM ? { tool: tool, n: n } : null;
    }
    function endTurn(t) {
      t.doing = null; t.repeating = null; t.updatedAt = Date.now();
      var end = t.ending || "review"; t.ending = "review";
      if (end === "needs") {
        t.status = "needs-input"; t.permission = t.permission || PERMISSIONS[visitorCount % PERMISSIONS.length];
        line(t, { note: "? " + t.permission + " (y/n)" });
      } else if (end === "asks") {
        t.status = "review"; t.asks = true; t.reply = t.question || QUESTIONS[0]; drafts.set(t.id, drafts.get(t.id) || "");
        line(t, { note: "Turn ended with a question." });
      } else {
        t.status = "review"; t.checks = t.checks || "npm test";
        t.reply = t.reply || "Done: the change is committed on " + t.branch + " and the tests pass.";
        line(t, { note: "Turn ended. Committed on " + t.branch + "." });
      }
    }
    function step(t) {
      if (t.status !== "running") return false;
      if (t.quietFor) { t.wakeIn--; if (t.wakeIn > 0) return false; t.quietFor = 0; line(t, { note: "(the long tool call returned)" }); }
      t.tick++;
      if (t.tick % t.pace) return false;
      var s = t.steps.shift();
      if (!s) { endTurn(t); return true; }
      line(t, { tool: s.tool, arg: s.arg }); t.tokens += s.tokens;
      t.doing = { text: s.tool + " " + s.arg, at: Date.now() }; t.updatedAt = Date.now();
      t.repeating = repeating(t);
      return true;
    }
    function finish(t, how) { // Board.finish(task, "merge" | "discard")
      if (how === "merge") { git("git merge --no-ff --no-edit " + t.branch, "Merge: card " + t.id + " into main"); merges.unshift(t.branch); }
      git("git worktree remove --force " + t.worktree, (how === "merge" ? "Merge" : "Discard") + ": card " + t.id);
      git("git branch -D " + t.branch, (how === "merge" ? "Merge" : "Discard") + ": card " + t.id);
      t.status = "done"; t.merged = how === "merge"; t.discarded = how !== "merge"; t.oldBranch = t.branch;
      t.worktree = undefined; t.branch = undefined; t.asks = false; t.updatedAt = Date.now();
      drafts.delete(t.id); doneOpen = true;
      announce((how === "merge" ? "Merged " : "Discarded ") + t.oldBranch + "; its worktree and branch are removed.");
    }

    /* ---------- actions ---------- */
    function act(fn) { return function () { menuOpen = ""; fn(); render(); }; }
    function addTask() {
      var prompt = promptBox.value.trim();
      if (!prompt) { promptBox.focus(); errorBox.textContent = "Type a task first."; return; }
      errorBox.textContent = "";
      var acc = ACCOUNTS[+accountBox.value] || ACCOUNTS[0];
      var title = titleBox.value.trim() || prompt.split(/[.\n]/)[0].slice(0, 60);
      var ends = ["asks", "needs", "review"];
      var t = task({ id: hexId(), title: title, prompt: prompt, provider: acc[0], account: acc[1], model: acc[2], parentId: parentId || undefined,
        createdAt: Date.now(), updatedAt: Date.now(), ending: ends[visitorCount % 3], question: QUESTIONS[visitorCount % QUESTIONS.length],
        permission: null, pace: 1, autoStart: 1 });
      visitorCount++;
      freshIds.add(t.id);
      titleBox.value = ""; promptBox.value = ""; parentId = "";
      announce("Added " + t.title + ". It starts in a moment in its own worktree.");
      render();
    }
    function sendFollowUp(t) {
      var text = (drafts.get(t.id) || "").trim();
      if (!text) return;
      t.prompts.push({ text: text }); drafts.delete(t.id);
      t.steps = followUpScript(); t.ending = "review"; t.reply = "";
      line(t, { note: "> " + text });
      start(t);
    }

    /* ---------- DOM ---------- */
    var wrap = el("div", { className: "ab" });
    root.appendChild(wrap);
    var status = el("p", { className: "sr", role: "status" });
    function announce(s) { status.textContent = s; }
    var playBtn = el("button", { type: "button", onclick: function () { playing = !playing; paintToolbar(); } });
    var stepBtn = el("button", { type: "button", textContent: "Step", title: "Advance every session by one tool call", onclick: function () { tick(true); } });
    function paintToolbar() { playBtn.textContent = playing ? "Pause sessions" : "Play sessions"; playBtn.className = playing ? "" : "primary"; playBtn.setAttribute("aria-pressed", String(!playing)); }
    paintToolbar();
    wrap.append(
      el("p", { className: "lead" }, "Many agents in parallel without collisions: ", el("b", { textContent: "each card owns a git worktree and a task/<id> branch" }),
        ", made when it starts and removed when you merge or discard it. Add a task, then answer, merge or discard."),
      el("div", { className: "toolbar" }, playBtn, stepBtn, el("span", { className: "sample", textContent: "Example data · simulated sessions" })),
      status);

    var subtaskOf = el("div", { className: "muted" });
    var titleBox = el("input", { placeholder: "Title (optional)", "aria-label": "Title (optional)" });
    var promptBox = el("textarea", { placeholder: "Task prompt, e.g. Add a --json flag to the export command", rows: 2, "aria-label": "Task prompt" });
    promptBox.addEventListener("keydown", function (e) { if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) { e.preventDefault(); addTask(); } });
    var accountBox = el("select", { "aria-label": "Account for new task", title: "Account for new task" });
    ["claude", "codex", "grok", "antigravity"].forEach(function (p) {
      var g = el("optgroup", { label: SHORT[p] });
      ACCOUNTS.forEach(function (a, i) { if (a[0] === p) g.append(el("option", { value: String(i), textContent: a[1] + " · " + PROVIDERS[p] })); });
      accountBox.append(g);
    });
    var errorBox = el("p", { className: "muted", role: "alert" });
    var form = el("section", { className: "form", "aria-label": "New task" }, subtaskOf, titleBox, promptBox,
      el("div", { className: "row" }, accountBox, Object.assign(el("button", { type: "button", textContent: "Add task", title: "Ctrl+Enter", onclick: addTask }), { className: "primary" })), errorBox);
    var columns = el("div", { className: "columns" });
    var gitBox = el("aside", { className: "git", "aria-label": "Git worktrees and branches" });
    wrap.append(el("div", { className: "layout-wrap" }, el("div", { className: "layout" }, form, gitBox, columns)));

    function btn(label, fn, weight, title, key) {
      var b = el("button", { type: "button", textContent: label, onclick: act(fn), title: title || "" });
      if (weight) b.className = weight;
      b.dataset.k = key || label;
      return b;
    }
    function meta(t) {
      var parent = get(t.parentId);
      return [t.id, t.account + " (" + SHORT[t.provider] + ")", t.model, t.merged && "merged", t.discarded && "discarded", parent && "↳ " + parent.title,
        "started " + clock(t.createdAt), ago(t.updatedAt)].filter(Boolean).join(" · ");
    }
    function terminal(t) {
      var running = live(t);
      var screen = el("div", { className: "card-terminal-screen", tabIndex: 0, "aria-label": "Session activity for " + t.title },
        t.lines.slice(-12).map(function (l) {
          return l.tool ? el("div", {}, el("span", { className: "tl-tool", textContent: "● " + l.tool }), " " + l.arg) : el("div", { className: "tl-note", textContent: l.note });
        }));
      return el("div", { className: "card-terminal" },
        el("div", { className: "card-terminal-header" }, el("span", { textContent: "Terminal · " + PROVIDERS[t.provider] }), el("span", { className: "muted", textContent: running ? "Live" : "Exited" })),
        screen);
    }
    function card(t) {
      var isLive = live(t), parent = get(t.parentId), actions = [];
      if (t.status === "queued") actions.push(btn("Start", function () { start(t); }, "primary"));
      if (t.status === "running") actions.push(btn("Stop", function () { t.status = "review"; t.interrupted = true; t.doing = null; t.repeating = null; t.quietFor = 0; line(t, { note: "^C stopped by you" }); t.updatedAt = Date.now(); }, "danger"));
      if (t.status === "needs-input") {
        actions.push(btn("Allow", function () { var m = /^Allow (\w+): (.*)\?$/.exec(t.permission || "") || [0, "Bash", "npm test"];
          line(t, { note: "y" }); t.permission = null; t.steps.unshift(S(m[1], m[2], 1980)); t.status = "running"; t.updatedAt = Date.now(); }, "primary", "Answer the permission prompt in the session's terminal"));
        actions.push(btn("Deny", function () { line(t, { note: "n" }); t.permission = null; t.status = "running"; t.updatedAt = Date.now(); }, "", "The session continues without it"));
      }
      if (t.status === "review" && t.interrupted) actions.push(btn("Resume", function () { t.interrupted = false; start(t); }, "primary"));
      if (t.status === "review" && !drafts.has(t.id)) actions.push(btn("Follow-up", function () { drafts.set(t.id, ""); }, ""));
      if (t.worktree && !isLive) actions.push(btn("Merge", function () { finish(t, "merge"); }, t.asks || t.interrupted ? "" : "primary", "git merge --no-ff task/" + t.id + ", then remove the worktree and branch"));
      if (t.worktree && !isLive) actions.push(btn("Discard worktree", function () { finish(t, "discard"); }, "danger", "Remove the worktree and delete the branch; the work is thrown away"));
      var more = btn("More", function () { menuOpen = menuOpen === t.id ? "" : t.id; }, "", "Task actions (on the real board, also by right-clicking the card)");
      more.setAttribute("aria-expanded", String(menuOpen === t.id)); more.setAttribute("aria-haspopup", "menu");
      // Re-wire More so act() does not clear menuOpen before toggling it.
      more.onclick = function () { menuOpen = menuOpen === t.id ? "" : t.id; render(); };
      actions.push(more);
      var menu = menuOpen === t.id ? el("div", { className: "menu", role: "menu" },
        t.status !== "done" ? btn("New subtask", function () { parentId = t.id; setTimeout(function () { promptBox.focus(); }, 0); }, "", "The subtask's branch starts from this card's branch") : null,
        btn("Delete task", function () {
          if (t.worktree) finish(t, "discard");
          tasks = tasks.filter(function (x) { return x.id !== t.id; });
          tasks.forEach(function (x) { if (x.parentId === t.id) x.parentId = undefined; });
        }, "", t.worktree ? "Discards its worktree and branch first" : "")) : null;
      if (menu) Array.prototype.forEach.call(menu.children, function (b) { b.setAttribute("role", "menuitem"); });

      var chips = [
        el("span", { className: "chip provider " + t.provider, textContent: SHORT[t.provider] }),
        t.status === "done" ? el("span", { className: "chip", textContent: t.merged ? "merged" : t.discarded ? "discarded" : "done" }) : null,
        t.branch ? el("span", { className: "chip branch", textContent: t.branch, title: "Worktree " + t.worktree + ", branched from " + t.base }) : null,
        t.asks && t.status === "review" ? el("span", { className: "chip asks", textContent: "Asked you something", title: "The last reply ends with a question or a list of options to choose from" }) : null,
        t.repeating ? el("span", { className: "chip repeating", textContent: "Repeating " + t.repeating.tool + " ×" + t.repeating.n, title: "The same tool call with the same input, this many times in a row in this prompt" }) : null,
        t.status === "running" && t.quietFor >= 10 ? el("span", { className: "chip quiet" + (t.quietFor >= 20 ? " late" : ""), textContent: "Quiet " + t.quietFor + " min",
          title: "Minutes since the last observed session or subagent activity. A long tool call can be quiet while still running." }) : null
      ];
      var prompts = t.prompts.map(function (p, i) { return { text: p.text, n: i + 1 }; }).reverse();
      var promptList = el("details", { className: "prompts" },
        el("summary", { textContent: prompts.length > 1 ? prompts.length + " prompts · " + prompts[0].text.split("\n")[0] : prompts[0].text.split("\n")[0] }),
        prompts.map(function (p) { return el("div", { className: "prompt" }, el("span", { className: "prompt-n", textContent: "#" + p.n + " " }), p.text); }));
      var details = el("details", { open: detailOpen.has(t.id) }, el("summary", { textContent: "Session details" }),
        el("div", { className: "muted meta", textContent: meta(t) }),
        t.worktree ? el("div", { className: "muted mono", textContent: "worktree " + t.worktree + " · branch " + t.branch + " from " + t.base }) : null,
        t.oldBranch ? el("div", { className: "muted mono", textContent: (t.merged ? "merged " : "discarded ") + t.oldBranch + "; worktree removed" }) : null);
      details.addEventListener("toggle", function () { if (details.open) detailOpen.add(t.id); else detailOpen.delete(t.id); });

      var followUp = null;
      if (drafts.has(t.id) && t.status === "review") {
        var box = el("textarea", { rows: 2, placeholder: t.asks ? "Your answer (Ctrl+Enter sends)" : "Follow-up (Ctrl+Enter sends)", value: drafts.get(t.id), "aria-label": "Follow-up for " + t.title });
        box.dataset.draftTarget = t.id;
        box.oninput = function () { drafts.set(t.id, box.value); };
        var go = act(function () { sendFollowUp(t); });
        box.onkeydown = function (e) { if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) { e.preventDefault(); go(); } };
        followUp = el("div", {}, box, el("div", { className: "row" }, btn("Send", function () { sendFollowUp(t); }, "primary"),
          t.asks ? null : btn("Cancel", function () { drafts.delete(t.id); }, "")));
      }
      var tokens = t.tokens ? el("div", { className: "muted cost", textContent: tokensShort(t.tokens) + " tokens · " + (isLive ? "partial measurement" : "complete session"),
        title: "Simulated. On the real board this comes from the session's own transcript." }) : null;
      var node = el("div", { className: "card" + (parent ? " child" : "") + (freshIds.has(t.id) ? " fresh" : "") },
        el("div", { className: "title" }, el("span", { className: isLive ? "dot live" : "dot", title: isLive ? "Session running" : "No session" }), t.title),
        el("div", { className: "chips" }, chips),
        t.doing && t.status === "running" ? el("div", { className: "doing", textContent: "doing: " + t.doing.text + " · " + (t.quietFor ? t.quietFor + " min" : Math.max(0, Math.round((Date.now() - t.doing.at) / 1000)) + " s") }) : null,
        t.status === "queued" && t.autoStart ? el("div", { className: "waiting", textContent: "Starting: making its worktree…" }) : null,
        t.status === "queued" && !t.autoStart && parent && parent.branch ? el("div", { className: "muted", textContent: "Start branches it from " + parent.branch + "." }) : null,
        t.status === "needs-input" ? el("div", { className: "waiting", textContent: "Waiting for you in its terminal: " + t.permission }) : null,
        t.interrupted && t.status === "review" ? el("div", { className: "waiting", textContent: "Interrupted: the last turn ended without finishing. Resume to continue." }) : null,
        details, promptList,
        t.reply ? el("div", { className: "reply", textContent: "↩ " + t.reply }) : null,
        (t.worktree && (isLive || t.lines.length)) ? terminal(t) : null,
        tokens,
        t.status === "review" && t.checks && !t.asks && !t.interrupted ? el("div", { className: "completion" }, el("div", { className: "muted", textContent: "Checks: " + t.checks }), el("div", { className: "met", textContent: "Acceptance checks passed." })) : null,
        el("div", { className: "row" }, actions), menu, followUp);
      node.dataset.task = t.id; node.dataset.status = t.status; node.dataset.provider = t.provider;
      return node;
    }

    function renderGit() {
      var wts = tasks.filter(function (t) { return t.worktree; });
      var running = tasks.filter(function (t) { return t.status === "running"; }).length;
      gitBox.replaceChildren(el("div", {},
        el("h4", { textContent: "Git, behind the board" }),
        el("div", { className: "muted stat", textContent: wts.length + " worktree" + (wts.length === 1 ? "" : "s") + " · " + running + " agent" + (running === 1 ? "" : "s") + " running at once" }),
        el("h5", { textContent: "git worktree list" }),
        el("div", { className: "wt main" }, el("div", { className: "path mono", textContent: "~/project" }), el("div", { className: "br mono", textContent: "[main]" + (merges.length ? " · " + merges.length + " merged" : "") }),
          el("div", { className: "who", textContent: "your checkout: no agent writes here" })),
        wts.length ? wts.map(function (t) {
          return el("div", { className: "wt" + (flash[t.id] ? " new" : "") },
            el("div", { className: "path mono", textContent: t.worktree }),
            el("div", { className: "br mono", textContent: "[" + t.branch + "] from " + t.base }),
            el("div", { className: "who" }, el("span", { className: "provider " + t.provider, textContent: SHORT[t.provider] }), " · " + t.title));
        }) : el("div", { className: "muted", textContent: "No task worktrees." }),
        merges.length ? el("div", { className: "muted mono", style: "font-size:11px;overflow-wrap:anywhere", textContent: "main ← " + merges.slice(0, 4).join(", ") }) : null,
        el("h5", { textContent: "Last git commands" }),
        el("ul", { className: "log mono" }, log.slice(0, 6).map(function (l) { return el("li", {}, l.cmd, el("span", { className: "why", textContent: l.why })); }))));
    }

    var drawn = "";
    function render() {
      var p = get(parentId);
      subtaskOf.replaceChildren.apply(subtaskOf, p ? ["Subtask of " + p.title + " ", Object.assign(el("button", { type: "button", textContent: "×", title: "Not a subtask", "aria-label": "Not a subtask", onclick: function () { parentId = ""; render(); } }))] : []);
      // Keep focus and selection across the rebuild, as board.js does.
      var active = root.activeElement, cardEl = active && active.closest && active.closest(".card");
      var focusTask = cardEl && cardEl.dataset.task, focusKey = active && active.dataset ? active.dataset.k : undefined;
      var isBox = active && active.dataset && active.dataset.draftTarget, sel = isBox ? [active.selectionStart, active.selectionEnd] : null;
      var focusSummary = active && active.tagName === "SUMMARY" && active.closest(".column") ? "done" : "";
      var scrolls = {};
      columns.querySelectorAll(".card-terminal-screen").forEach(function (s) { var id = s.closest(".card").dataset.task; scrolls[id] = s.scrollHeight - s.scrollTop - s.clientHeight < 8; });

      var byNewest = function (a, b) { return b.updatedAt - a.updatedAt; };
      columns.replaceChildren.apply(columns, COLUMNS.map(function (c) {
        var key = c[0], label = c[1];
        var here = tasks.filter(function (t) { return t.status === key; }), cards = [];
        var visit = function (t) { cards.push(t); here.filter(function (x) { return x.parentId === t.id; }).sort(byNewest).forEach(visit); };
        here.filter(function (t) { return !here.some(function (x) { return x.id === t.parentId; }); }).sort(byNewest).forEach(visit);
        var head = el("h3", { textContent: label + " (" + cards.length + ")" });
        head.dataset.status = key; head.dataset.count = cards.length;
        if (key !== "done") return el("section", { className: "column" + (cards.length ? "" : " empty"), "aria-label": label }, head, cards.map(card));
        var box = el("details", { className: "column", open: doneOpen }, el("summary", {}, head), cards.map(card));
        head.textContent = (doneOpen ? "▾ " : "▸ ") + label + " (" + cards.length + ")";
        box.classList.toggle("empty", !doneOpen || !cards.length);
        box.addEventListener("toggle", function () { if (doneOpen !== box.open) { doneOpen = box.open; render(); } });
        return box;
      }));
      freshIds.clear();
      columns.querySelectorAll(".card-terminal-screen").forEach(function (s) { var id = s.closest(".card").dataset.task; if (scrolls[id] !== false) s.scrollTop = s.scrollHeight; });
      if (focusTask) {
        var c2 = columns.querySelector('.card[data-task="' + focusTask + '"]');
        var target = c2 && (isBox ? c2.querySelector("textarea[data-draft-target]") : focusKey ? c2.querySelector('[data-k="' + focusKey + '"]') : null);
        if (target) { target.focus({ preventScroll: true }); if (sel) target.setSelectionRange(sel[0], sel[1]); }
        else if (c2) { var first = c2.querySelector("button"); if (first) first.focus({ preventScroll: true }); }
      } else if (focusSummary) { var s = columns.querySelector("details.column > summary"); if (s) s.focus({ preventScroll: true }); }
      renderGit();
    }

    /* ---------- the clock ---------- */
    function tick(force) {
      if (!force && (!playing || document.hidden)) return;
      var changed = false;
      tasks.forEach(function (t) {
        if (t.status === "queued" && t.autoStart) { t.autoStart = 0; start(t); changed = true; return; }
        if (step(t)) changed = true;
        else if (t.status === "running") changed = true; // the doing line's seconds
      });
      Object.keys(flash).forEach(function (id) { if (--flash[id] <= 0) delete flash[id]; });
      if (changed || force) render();
    }
    var timer = setInterval(tick, 1100);
    render();
    if (reduced) announce("Reduced motion: sessions are paused. Use Play sessions or Step.");

    return function cleanup() {
      clearInterval(timer);
      host.remove();
    };
  }

  window.ResumeDash.registerDemo(1, {
    title: "Run agents side by side on a board",
    blurb: "A browser copy of Entomatical's VS Code board, using its real card markup, styles, columns and labels. The agent sessions, tokens and git commands are simulated; in the extension each card is a live Claude Code, Codex, Grok or Antigravity session in its own git worktree.",
    source: "agentboard-public/media/board.js, media/board.css, media/card-terminal.js, src/board.ts, src/git.ts",
    mount: mount
  });
})();
