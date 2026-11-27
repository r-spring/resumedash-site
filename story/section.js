/* "What changed" story section. Classic script: needs story/data.js loaded first (window.RD_STORY).
   Usage: window.ResumeDash.renderStory(containerElement) */
(function () {
  "use strict";

  var SHORT = {
    simple: "Start simple",
    prove: "Green is not proof",
    canon: "One source of truth",
    isolate: "Isolate agents",
    memory: "Written memory",
    refute: "A second agent refutes",
    measure: "Count, fix, recount"
  };

  var CSS = [
    ".rd-story{color:var(--ink);font:inherit;line-height:1.55;max-width:1100px;margin:0 auto;overflow-wrap:anywhere}",
    ".rd-story *{box-sizing:border-box}",
    ".rd-story .rd-story-head h2{font-size:clamp(22px,3.2vw,30px);line-height:1.2;margin:0 0 6px}",
    ".rd-story .rd-story-head p{margin:0;color:var(--ink-2);max-width:68ch}",
    ".rd-story h3.rd-story-sub{font-size:13px;letter-spacing:.06em;text-transform:uppercase;color:var(--ink-3);margin:36px 0 14px;font-weight:600}",
    ".rd-story .rd-story-src{display:block;font-size:12px;color:var(--ink-3);margin-top:6px;font-family:'JetBrains Mono',ui-monospace,SFMono-Regular,Menlo,monospace;line-height:1.45}",
    /* timeline */
    ".rd-story .rd-story-arc{list-style:none;margin:0;padding:0;position:relative}",
    ".rd-story .rd-story-arc::before{content:'';position:absolute;left:7px;top:6px;bottom:6px;width:2px;background:var(--line)}",
    ".rd-story .rd-story-beat{position:relative;padding:0 0 22px 32px;display:grid;grid-template-columns:1fr;gap:2px}",
    ".rd-story .rd-story-beat:last-child{padding-bottom:0}",
    ".rd-story .rd-story-beat::before{content:'';position:absolute;left:0;top:5px;width:16px;height:16px;border-radius:50%;background:var(--surface);border:2px solid var(--ink-3)}",
    ".rd-story .rd-story-beat:last-child::before{border-color:var(--accent);background:var(--accent)}",
    ".rd-story .rd-story-when{font-size:13px;font-weight:600;color:var(--accent)}",
    ".rd-story .rd-story-beat h4{margin:0;font-size:17px;line-height:1.3}",
    ".rd-story .rd-story-beat p{margin:2px 0 0;color:var(--ink-2);max-width:72ch}",
    "@media (min-width:760px){.rd-story .rd-story-beat{grid-template-columns:130px 1fr;column-gap:18px}.rd-story .rd-story-beat .rd-story-when{grid-row:1 / span 3;padding-top:1px}}",
    /* lesson picker */
    ".rd-story .rd-story-tabs{display:flex;flex-wrap:wrap;gap:8px;margin:0 0 16px;padding:0}",
    ".rd-story button{font:inherit;cursor:pointer}",
    ".rd-story .rd-story-tab{border:1px solid var(--line);background:var(--surface);color:var(--ink);border-radius:999px;padding:7px 14px;font-size:14px;line-height:1.3;display:inline-flex;gap:8px;align-items:center;min-height:36px}",
    ".rd-story .rd-story-tab .rd-story-n{font-size:12px;color:var(--ink-3);font-variant-numeric:tabular-nums}",
    ".rd-story .rd-story-tab:hover{border-color:var(--ink-3)}",
    ".rd-story .rd-story-tab[aria-selected='true']{background:var(--ink);color:var(--bg);border-color:var(--ink)}",
    ".rd-story .rd-story-tab[aria-selected='true'] .rd-story-n{color:var(--bg);opacity:.75}",
    ".rd-story button:focus-visible{outline:3px solid var(--accent);outline-offset:2px}",
    ".rd-story .rd-story-panel{background:var(--surface);border:1px solid var(--line);border-radius:14px;padding:clamp(16px,3vw,26px)}",
    ".rd-story .rd-story-panel:focus-visible{outline:3px solid var(--accent);outline-offset:2px}",
    ".rd-story .rd-story-lesson{font-size:clamp(18px,2.4vw,22px);line-height:1.3;margin:0 0 18px;font-weight:600}",
    ".rd-story .rd-story-cols{display:grid;grid-template-columns:1fr;gap:14px}",
    "@media (min-width:860px){.rd-story .rd-story-cols{grid-template-columns:repeat(3,minmax(0,1fr))}}",
    ".rd-story .rd-story-col{background:var(--surface-2);border-radius:10px;padding:14px 16px;min-width:0}",
    ".rd-story .rd-story-col h5{margin:0 0 2px;font-size:12px;letter-spacing:.06em;text-transform:uppercase;color:var(--ink-3)}",
    ".rd-story .rd-story-col .rd-story-cwhen{font-size:13px;font-weight:600;color:var(--ink-2);margin-bottom:8px}",
    ".rd-story .rd-story-col p{margin:0 0 10px;font-size:15px}",
    ".rd-story blockquote{margin:10px 0 0;padding:8px 0 2px 12px;border-left:3px solid var(--accent);font-size:14px;color:var(--ink)}",
    ".rd-story blockquote q{quotes:'\\201C' '\\201D'}",
    ".rd-story .rd-story-col.rd-story-then blockquote{border-left-color:var(--ink-3)}",
    /* figures */
    ".rd-story .rd-story-figs{margin:14px 0 0;display:grid;gap:14px}",
    ".rd-story .rd-story-fig{margin:0}",
    ".rd-story .rd-story-fig figcaption{font-size:13px;font-weight:600;margin-bottom:6px}",
    ".rd-story .rd-story-bar{display:grid;grid-template-columns:52px 1fr;align-items:center;gap:8px;font-size:12px;color:var(--ink-2);margin:3px 0}",
    ".rd-story .rd-story-track{position:relative;height:18px;background:var(--surface);border:1px solid var(--line);border-radius:4px;overflow:hidden}",
    ".rd-story .rd-story-fill{position:absolute;left:0;top:0;bottom:0;border-radius:3px 0 0 3px;transition:width .5s ease}",
    ".rd-story .rd-story-fill.rd-story-b{background:var(--ink-3)}",
    ".rd-story .rd-story-fill.rd-story-a{background:var(--accent)}",
    ".rd-story .rd-story-val{position:absolute;top:50%;transform:translateY(-50%);font-size:12px;font-weight:600;color:var(--ink);font-variant-numeric:tabular-nums;white-space:nowrap}",
    ".rd-story .rd-story-foot{display:flex;flex-wrap:wrap;gap:12px 18px;align-items:center;justify-content:space-between;margin-top:18px;padding-top:14px;border-top:1px solid var(--line)}",
    ".rd-story .rd-story-applied{display:flex;flex-wrap:wrap;gap:6px;align-items:center;font-size:13px;color:var(--ink-2);margin:0;padding:0;list-style:none}",
    ".rd-story .rd-story-applied li{background:var(--surface-2);border:1px solid var(--line);border-radius:999px;padding:2px 10px}",
    ".rd-story .rd-story-applied .rd-story-alabel{background:none;border:0;padding:0 2px 0 0;color:var(--ink-3)}",
    ".rd-story .rd-story-go{border:0;background:var(--accent);color:var(--surface);border-radius:8px;padding:9px 16px;font-weight:600;font-size:14px;min-height:40px}",
    ".rd-story .rd-story-go:hover{filter:brightness(1.06)}",
    /* models */
    ".rd-story .rd-story-models{list-style:none;margin:0;padding:0;display:grid;grid-template-columns:repeat(auto-fill,minmax(230px,1fr));gap:12px;counter-reset:rdm}",
    ".rd-story .rd-story-model{background:var(--surface);border:1px solid var(--line);border-radius:12px;padding:14px 16px;counter-increment:rdm;position:relative}",
    ".rd-story .rd-story-model::before{content:counter(rdm);position:absolute;right:14px;top:12px;font-size:12px;color:var(--ink-3);font-variant-numeric:tabular-nums}",
    ".rd-story .rd-story-model h4{margin:2px 0 6px;font-size:16px;line-height:1.3;padding-right:18px}",
    ".rd-story .rd-story-model p{margin:0;font-size:14px;color:var(--ink-2)}",
    "@media (prefers-reduced-motion:reduce){.rd-story .rd-story-fill{transition:none}}"
  ].join("\n");

  function el(tag, attrs, kids) {
    var n = document.createElement(tag);
    if (attrs) Object.keys(attrs).forEach(function (k) {
      if (k === "text") n.textContent = attrs[k];
      else if (k === "className") n.className = attrs[k];
      else n.setAttribute(k, attrs[k]);
    });
    (kids || []).forEach(function (c) { if (c) n.appendChild(typeof c === "string" ? document.createTextNode(c) : c); });
    return n;
  }

  function injectStyle() {
    if (document.getElementById("rd-story-style")) return;
    var s = document.createElement("style");
    s.id = "rd-story-style";
    s.textContent = CSS;
    document.head.appendChild(s);
  }

  function quoteBlock(quote, source) {
    if (!quote) return null;
    return el("blockquote", null, [
      el("q", { text: quote }),
      source ? el("span", { className: "rd-story-src", text: source }) : null
    ]);
  }

  function decimals(v) { var t = String(v).split(".")[1]; return t ? t.length : 0; }
  function fmt(v, dp) {
    if (typeof v !== "number") return String(v);
    if (dp) return v.toFixed(dp);
    if (Math.abs(v) >= 1000) return v.toLocaleString("en");
    return String(v);
  }

  function figure(f) {
    var max = Math.max(Math.abs(f.before), Math.abs(f.after)) || 1;
    var dp = Math.max(decimals(f.before), decimals(f.after));
    function bar(label, value, cls) {
      // the longer bar fills 80% of the track so the value label always fits after it
      var pct = Math.max(0, Math.abs(value) / max * 80);
      var fill = el("span", { className: "rd-story-fill " + cls });
      fill.style.width = "0%";
      var val = el("span", { className: "rd-story-val", text: fmt(value, dp) });
      val.style.left = "calc(" + pct + "% + 6px)";
      requestAnimationFrame(function () { requestAnimationFrame(function () { fill.style.width = pct + "%"; }); });
      return el("div", { className: "rd-story-bar" }, [
        el("span", { text: label }),
        el("span", { className: "rd-story-track", role: "img", "aria-label": label + ": " + fmt(value, dp) }, [fill, val])
      ]);
    }
    return el("figure", { className: "rd-story-fig" }, [
      el("figcaption", { text: f.label }),
      bar("Before", f.before, "rd-story-b"),
      bar("After", f.after, "rd-story-a"),
      f.source ? el("span", { className: "rd-story-src", text: f.source }) : null
    ]);
  }

  function lessonPanel(L, panel) {
    panel.textContent = "";
    panel.appendChild(el("p", { className: "rd-story-lesson", text: L.lesson }));
    var s = L.struggle, c = L.change, p = L.proof;
    var cols = el("div", { className: "rd-story-cols" }, [
      el("section", { className: "rd-story-col rd-story-then", "aria-label": "Then" }, [
        el("h5", { text: "Then" }),
        el("div", { className: "rd-story-cwhen", text: s.when }),
        el("p", { text: s.text }),
        quoteBlock(s.quote, s.source)
      ]),
      el("section", { className: "rd-story-col", "aria-label": "What changed" }, [
        el("h5", { text: "What changed" }),
        el("div", { className: "rd-story-cwhen", text: c.when }),
        el("p", { text: c.text }),
        quoteBlock(c.quote, c.source)
      ]),
      el("section", { className: "rd-story-col", "aria-label": "Proof" }, [
        el("h5", { text: "Proof" }),
        el("p", { text: p.text }),
        quoteBlock(p.quote, p.quoteSource),
        p.figures && p.figures.length ? el("div", { className: "rd-story-figs" }, p.figures.map(figure)) : null,
        !p.quote && !(p.figures && p.figures.length) && p.source ? el("span", { className: "rd-story-src", text: p.source }) : null
      ])
    ]);
    panel.appendChild(cols);

    var applied = el("ul", { className: "rd-story-applied", "aria-label": "Applied in" },
      [el("li", { className: "rd-story-alabel", text: "Applied in" })].concat((L.appliedIn || []).map(function (n) { return el("li", { text: n }); })));
    var foot = el("div", { className: "rd-story-foot" }, [applied]);
    if (L.demoRank != null) {
      var go = el("button", { type: "button", className: "rd-story-go", text: "See it working" });
      go.addEventListener("click", function () {
        document.dispatchEvent(new CustomEvent("rd-open-project", { detail: { rank: L.demoRank } }));
      });
      foot.appendChild(go);
    }
    panel.appendChild(foot);
  }

  function render(container) {
    var D = window.RD_STORY;
    if (!container || !D) return;
    injectStyle();
    container.textContent = "";
    var root = el("div", { className: "rd-story" });
    var uid = "rds" + Math.random().toString(36).slice(2, 7);

    root.appendChild(el("header", { className: "rd-story-head" }, [
      el("h2", { text: "What I got wrong, and what fixed it" }),
      el("p", { text: "In July 2025 I described myself in a project README as a \u201clazy hack/vibe coder\u201d. These are the mistakes that changed how I work, each with the commit or file where it happened and the evidence that the fix worked." })
    ]));

    // (a) arc
    root.appendChild(el("h3", { className: "rd-story-sub", text: "Then to now" }));
    root.appendChild(el("ol", { className: "rd-story-arc" }, D.arc.map(function (b) {
      return el("li", { className: "rd-story-beat" }, [
        el("span", { className: "rd-story-when", text: b.when }),
        el("h4", { text: b.title }),
        el("p", { text: b.text }),
        el("span", { className: "rd-story-src", text: b.source })
      ]);
    })));

    // (b) lessons explorer
    root.appendChild(el("h3", { className: "rd-story-sub", id: uid + "-lh", text: "Then / What changed / Proof" }));
    var tabs = el("div", { className: "rd-story-tabs", role: "tablist", "aria-labelledby": uid + "-lh" });
    var panel = el("div", { className: "rd-story-panel", role: "tabpanel", tabindex: "0", id: uid + "-panel" });
    var buttons = D.lessons.map(function (L, i) {
      var b = el("button", {
        type: "button", role: "tab", className: "rd-story-tab", id: uid + "-t" + i,
        "aria-selected": "false", "aria-controls": uid + "-panel", tabindex: "-1", "data-id": L.id
      }, [el("span", { className: "rd-story-n", text: String(i + 1) }), SHORT[L.id] || L.lesson]);
      b.addEventListener("click", function () { select(i); });
      b.addEventListener("keydown", function (e) {
        var k = e.key, n = buttons.length, j = null;
        if (k === "ArrowRight" || k === "ArrowDown") j = (i + 1) % n;
        else if (k === "ArrowLeft" || k === "ArrowUp") j = (i - 1 + n) % n;
        else if (k === "Home") j = 0;
        else if (k === "End") j = n - 1;
        if (j !== null) { e.preventDefault(); select(j); buttons[j].focus(); }
      });
      tabs.appendChild(b);
      return b;
    });
    function select(i) {
      buttons.forEach(function (b, j) {
        b.setAttribute("aria-selected", j === i ? "true" : "false");
        b.setAttribute("tabindex", j === i ? "0" : "-1");
      });
      panel.setAttribute("aria-labelledby", buttons[i].id);
      lessonPanel(D.lessons[i], panel);
    }
    root.appendChild(tabs);
    root.appendChild(panel);

    // (c) models
    root.appendChild(el("h3", { className: "rd-story-sub", text: "How I work with models, over time" }));
    root.appendChild(el("ol", { className: "rd-story-models" }, D.models.map(function (m) {
      return el("li", { className: "rd-story-model" }, [
        el("span", { className: "rd-story-when", text: m.when }),
        el("h4", { text: m.practice }),
        el("p", { text: m.text }),
        el("span", { className: "rd-story-src", text: m.source })
      ]);
    })));

    container.appendChild(root);
    if (buttons.length) select(0);
  }

  window.ResumeDash = window.ResumeDash || {};
  window.ResumeDash.renderStory = render;
})();
