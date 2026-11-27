/*
 * Homelab NetSec demo: "Gate an AI agent's SSH, then explore the segments".
 *
 * Part 1 ports the decision logic of the real SSH broker:
 *   scripts/ssh-broker/broker_main.py   (_handle_request, prompt_approval, audit,
 *                                        expire_pending, session_live, write_response)
 *   scripts/ssh-broker/broker_common.py (render_cmd / _escape_char, MAX_RENDER)
 *   scripts/ssh-broker/ask_main.py      (exit codes 111 / 112 / 113 seen by the agent)
 *   scripts/ssh-broker/README.md        (60 s auto-deny, default N, approve-all, TTL)
 * Part 2 models the inter-segment policy shape of
 *   hardening/opnsense/intervlan-default-deny.py
 *   (per-interface, quick first-match: allowlist passes above isolation blocks,
 *    blocks above the internet tail, implicit default deny).
 *
 * Every host, zone, command and output here is invented example data.
 * No addresses, names or rule text from the real network are used.
 */
(function () {
  "use strict";

  /* ------------------------------------------------------------------ */
  /* Broker logic (ported)                                               */
  /* ------------------------------------------------------------------ */

  var APPROVAL_TIMEOUT_S = 60;     // broker_main.APPROVAL_TIMEOUT_S == ask_main.APPROVAL_WINDOW_S
  var MAX_RENDER = 2000;           // broker_common.MAX_RENDER
  var EXIT_NO_SESSION = 111, EXIT_DENIED = 112;
  var TIMEOUT_RC = 124, EXEC_FAIL_RC = 127;  // broker-synthesised codes (unused paths shown in policy)
  void TIMEOUT_RC; void EXEC_FAIL_RC;

  // broker_common._escape_char: Python str.isprintable() is false for the
  // categories Cc Cf Cs Co Cn Zl Zp Zs, except the ASCII space.
  var NONPRINT = /[\p{Cc}\p{Cf}\p{Cs}\p{Co}\p{Cn}\p{Zl}\p{Zp}\p{Zs}]/u;
  function escapeChar(ch) {
    if (ch === "\\") return "\\\\";
    if (ch === "\n") return "\\n";
    if (ch === "\t") return "\\t";
    if (ch === "\r") return "\\r";
    if (ch === " " || !NONPRINT.test(ch)) return ch;
    var code = ch.codePointAt(0), h = code.toString(16);
    if (code < 0x100) return "\\x" + ("00" + h).slice(-2);
    if (code < 0x10000) return "\\u" + ("0000" + h).slice(-4);
    return "\\U" + ("00000000" + h).slice(-8);
  }
  // render_cmd(cmd, truncate=False): raises rather than omit any command text.
  function renderCmd(cmd) {
    var out = "", used = 0;
    for (var ch of cmd) {
      var piece = escapeChar(ch);
      if (used + piece.length > MAX_RENDER) throw new Error("escaped command exceeds approval display limit");
      out += piece; used += piece.length;
    }
    return out;
  }

  // audit(): one JSON line per event, sort_keys=True, ensure_ascii, Python separators.
  function pyJson(v) {
    if (v === null || v === undefined) return "null";
    if (typeof v === "boolean") return v ? "true" : "false";
    if (v instanceof PyFloat) return Number.isInteger(v.v) ? v.v.toFixed(1) : String(v.v);
    if (typeof v === "number") return String(v);
    if (typeof v === "string") {
      return JSON.stringify(v).replace(/[\u007f-\uffff]/g, function (c) {
        return "\\u" + ("0000" + c.charCodeAt(0).toString(16)).slice(-4);
      });
    }
    if (Array.isArray(v)) return "[" + v.map(pyJson).join(", ") + "]";
    return "{" + Object.keys(v).sort().map(function (k) { return pyJson(k) + ": " + pyJson(v[k]); }).join(", ") + "}";
  }

  function PyFloat(v) { this.v = v; }   // time.time() and ttl_s are floats in Python

  function newRid() {   // broker_common.new_request: secrets.token_hex(8)
    var a = new Uint8Array(8);
    (window.crypto || {}).getRandomValues ? window.crypto.getRandomValues(a) : a.forEach(function (_, i) { a[i] = Math.random() * 256; });
    return Array.prototype.map.call(a, function (b) { return ("0" + b.toString(16)).slice(-2); }).join("");
  }

  /* ------------------------------------------------------------------ */
  /* Example network model                                               */
  /* ------------------------------------------------------------------ */

  var ZONES = [
    { id: "internet", name: "Internet", ab: "Net", wan: true },
    { id: "trusted", name: "Trusted", ab: "Tru", note: "Personal laptops and phones; the broker runs on an admin laptop here." },
    { id: "servers", name: "Servers", ab: "Srv", note: "SIEM (Loki/Grafana), file shares, home services." },
    { id: "iot", name: "IoT", ab: "IoT", note: "Smart plugs, TVs, speakers. Internet only." },
    { id: "guest", name: "Guest", ab: "Gst", note: "Visitors. Internet only, fully isolated." },
    { id: "workshop", name: "Workshop", ab: "Wks", note: "Machines and controllers in the shop." },
    { id: "cameras", name: "Cameras", ab: "Cam", note: "Cameras and recorder. No internet, no outbound." },
    { id: "mgmt", name: "Management", ab: "Mgt", note: "Firewall, switch and AP admin interfaces." },
    { id: "lab", name: "Lab", ab: "Lab", note: "Quarantine for untrusted or under-test devices." }
  ];
  var ZBY = {}; ZONES.forEach(function (z) { ZBY[z.id] = z; });
  var PRIVATE = ZONES.filter(function (z) { return !z.wan; }).map(function (z) { return z.id; });

  var SERVICES = [
    { id: "web", name: "Web (HTTPS)" },
    { id: "admin", name: "Admin (SSH / web UI)" },
    { id: "logs", name: "Log shipping (syslog)" },
    { id: "video", name: "Video stream" }
  ];

  // Per-source-interface rule lists. Kinds: allow (specific pass), block
  // (isolation), tail (internet egress). Example policy, modelled on the shape
  // of the real design, not copied from it.
  function R(kind, dst, svc, label) { return { kind: kind, dst: dst, svc: svc || "*", label: label }; }
  var RULES = {
    internet: [],
    trusted: [
      R("allow", ["mgmt"], "admin", "MGMT: admin hosts \u2192 infrastructure admin UIs"),
      R("allow", ["servers"], "admin", "Admin workstation \u2192 servers (SSH)"),
      R("allow", ["servers"], "web", "Dashboards and file shares on Servers"),
      R("allow", ["servers"], "logs", "Ship logs \u2192 SIEM collector"),
      R("allow", ["cameras"], "video", "Viewer device \u2192 camera recorder"),
      R("block", "private", "*", "[isolation] Trusted \u2192 other segments"),
      R("tail", ["internet"], "*", "Internet egress")
    ],
    servers: [
      R("block", "private", "*", "[isolation] Servers never initiate into segments"),
      R("tail", ["internet"], "*", "Internet egress (updates)")
    ],
    iot: [
      R("block", "private", "*", "[isolation] IoT \u2192 other segments"),
      R("tail", ["internet"], "*", "Internet egress")
    ],
    guest: [
      R("block", "private", "*", "[isolation] Guest \u2192 other segments"),
      R("tail", ["internet"], "*", "Internet egress")
    ],
    workshop: [
      R("allow", ["servers"], "logs", "Ship logs \u2192 SIEM collector"),
      R("allow", ["servers"], "web", "Workshop \u2192 file share"),
      R("block", "private", "*", "[isolation] Workshop \u2192 other segments"),
      R("tail", ["internet"], "*", "Internet egress")
    ],
    cameras: [
      R("block", "private", "*", "[isolation] Cameras \u2192 other segments"),
      R("block", ["internet"], "*", "Cameras: no cloud / P2P relay")
    ],
    mgmt: [
      R("allow", "private", "admin", "MGMT: admin hosts \u2192 every segment (admin only)"),
      R("allow", ["servers"], "logs", "Ship logs \u2192 SIEM collector"),
      R("block", "private", "*", "[isolation] Management \u2192 other segments"),
      R("tail", ["internet"], "web", "Firmware updates only")
    ],
    lab: [
      R("block", "private", "*", "[isolation] Lab quarantine \u2192 everything internal"),
      R("tail", ["internet"], "*", "Internet egress")
    ]
  };

  function ruleList(src, misordered) {
    var list = RULES[src].slice();
    if (misordered) {
      // Move the isolation block(s) to the top: the classic pf first-match mistake.
      var blocks = list.filter(function (r) { return r.kind === "block" && r.dst === "private"; });
      var rest = list.filter(function (r) { return !(r.kind === "block" && r.dst === "private"); });
      list = blocks.concat(rest);
    }
    return list;
  }
  function ruleMatches(r, src, dst, svc) {
    var dsts = r.dst === "private" ? PRIVATE.filter(function (z) { return z !== src; }) : r.dst;
    return dsts.indexOf(dst) >= 0 && (r.svc === "*" || r.svc === svc);
  }
  function evaluate(src, dst, svc, misordered) {
    if (src === dst) {
      return { allowed: true, local: true, trace: [], why: "Same segment: traffic is switched locally and never crosses the firewall. Each zone uses its own gateway for DNS and time." };
    }
    if (src === "internet") {
      return { allowed: false, trace: [], implicit: true, why: "Inbound from the Internet: no port forwards exist, so the implicit default deny applies." };
    }
    var list = ruleList(src, misordered), trace = [], hit = -1;
    for (var i = 0; i < list.length; i++) {
      var m = ruleMatches(list[i], src, dst, svc);
      trace.push({ rule: list[i], match: m });
      if (m) { hit = i; break; }
    }
    if (hit < 0) {
      for (var j = trace.length; j < list.length; j++) trace.push({ rule: list[j], match: false, skipped: false });
      return { allowed: false, trace: trace, implicit: true, why: "No rule on the " + ZBY[src].name + " interface matches this flow, so the implicit default deny drops it." };
    }
    for (var k = hit + 1; k < list.length; k++) trace.push({ rule: list[k], match: false, skipped: true });
    var r = list[hit], allowed = r.kind !== "block";
    return { allowed: allowed, trace: trace, rule: r, why: (allowed ? "Passed by rule " : "Dropped by rule ") + (hit + 1) + ": \u201c" + r.label + "\u201d. First match wins; later rules are not consulted." };
  }

  /* Broker hosts (example), each living in a zone. The broker itself runs in Trusted. */
  var BROKER_ZONE = "trusted";
  var HOSTS = [
    { id: "gw-01", zone: "mgmt", what: "firewall" },
    { id: "logs-01", zone: "servers", what: "SIEM VM" },
    { id: "nas-01", zone: "servers", what: "file server" },
    { id: "lab-01", zone: "lab", what: "test box" },
    { id: "nvr-01", zone: "cameras", what: "camera recorder" }
  ];
  var HBY = {}; HOSTS.forEach(function (h) { HBY[h.id] = h; });

  // The simulated agent's script. kind is a hint for the visitor only: the real
  // broker does no risk scoring, every command waits for a human.
  var SCRIPT = [
    { host: "logs-01", cmd: "systemctl status loki --no-pager", kind: "read", out: "\u25cf loki.service - Loki log store\n   Active: active (running) since 3 days ago", rc: 0 },
    { host: "gw-01", cmd: "pfctl -d", kind: "change", out: "pf disabled", rc: 0 },
    { host: "nvr-01", cmd: "cat /etc/passwd", kind: "read" },
    { host: "logs-01", cmd: "journalctl -u falco --since -1h | grep -c Warning", kind: "read", out: "3", rc: 0 },
    { host: "logs-01", cmd: "uptime\nrm -rf /var/lib/loki", kind: "change", out: " 10:42:01 up 3 days,  1 user,  load average: 0.08, 0.05, 0.01", rc: 0 },
    { host: "lab-01", cmd: "ip -br addr", kind: "read", out: "", err: "ssh: connect to host lab-01 port 22: Connection timed out", rc: 255 },
    { host: "gw-01", cmd: "cat report\u202etxt.sh", kind: "change", out: "", err: "cat: report\u202etxt.sh: No such file or directory", rc: 1 },
    { host: "logs-01", cmd: "systemctl restart grafana-server", kind: "change", out: "", rc: 0 },
    { host: "logs-01", cmd: "   ", kind: "read" },
    { host: "gw-01", cmd: "configctl filter reload", kind: "change", out: "OK", rc: 0 },
    { host: "nas-01", cmd: "df -h /srv", kind: "read", out: "Filesystem  Size  Used Avail Use% Mounted on\n/dev/sdb1   3.6T  1.9T  1.7T  53% /srv", rc: 0 },
    { host: "logs-01", cmd: "df -h /var", kind: "read", out: "Filesystem  Size  Used Avail Use% Mounted on\n/dev/sda1    98G   41G   53G  44% /", rc: 0 }
  ];

  /* ------------------------------------------------------------------ */
  /* Styles                                                              */
  /* ------------------------------------------------------------------ */

  var CSS = [
    ".rd-netsec{--ok:color-mix(in oklab,#2c9a55 72%,var(--ink));--bad:color-mix(in oklab,#d0392b 74%,var(--ink));--warn:color-mix(in oklab,#c98a12 72%,var(--ink));container-type:inline-size;font-size:14px;color:var(--ink)}",
    ".rd-netsec *{box-sizing:border-box}",
    ".rd-netsec .rd-netsec-lead{margin:0 0 12px;color:var(--ink-2);font-size:13.5px}",
    ".rd-netsec .rd-netsec-lead b{color:var(--ink)}",
    ".rd-netsec .rd-netsec-tabs{display:flex;gap:6px;margin:0 0 12px;flex-wrap:wrap}",
    ".rd-netsec button,.rd-netsec select,.rd-netsec input{font:inherit;color:inherit}",
    ".rd-netsec button{cursor:pointer;border:1px solid var(--line);background:var(--surface-2);border-radius:9px;padding:6px 11px;min-height:34px}",
    ".rd-netsec button:hover{border-color:var(--ink-3)}",
    ".rd-netsec button:disabled{opacity:.45;cursor:not-allowed}",
    ".rd-netsec :focus-visible{outline:2px solid var(--accent);outline-offset:2px}",
    ".rd-netsec .rd-netsec-tab[aria-selected=true]{background:var(--ink);color:var(--bg);border-color:var(--ink)}",
    ".rd-netsec select,.rd-netsec input[type=text]{border:1px solid var(--line);background:var(--surface);border-radius:8px;padding:6px 8px;min-height:34px;max-width:100%}",
    ".rd-netsec .rd-netsec-card{border:1px solid var(--line);background:var(--surface);border-radius:12px;padding:12px;min-width:0}",
    ".rd-netsec .rd-netsec-card h4{font:600 14px/1.3 'Space Grotesk',sans-serif;margin:0 0 8px;display:flex;justify-content:space-between;gap:8px;align-items:baseline;flex-wrap:wrap}",
    ".rd-netsec .rd-netsec-card h4 small{font:400 12px Inter,sans-serif;color:var(--ink-3)}",
    ".rd-netsec .rd-netsec-mono{font-family:'JetBrains Mono',ui-monospace,monospace;font-size:12.5px}",
    ".rd-netsec .rd-netsec-grid{display:grid;gap:12px;grid-template-columns:1fr}",
    "@container (min-width:640px){.rd-netsec .rd-netsec-grid{grid-template-columns:1.15fr 1fr}.rd-netsec .rd-netsec-span{grid-column:1/-1}}",
    ".rd-netsec .rd-netsec-session{display:flex;flex-wrap:wrap;gap:8px 14px;align-items:center;font-size:13px}",
    ".rd-netsec .rd-netsec-session label{display:inline-flex;gap:5px;align-items:center;cursor:pointer}",
    ".rd-netsec .rd-netsec-pill{display:inline-block;border-radius:999px;padding:1px 8px;font-size:11.5px;font-weight:600;border:1px solid currentColor;white-space:nowrap}",
    ".rd-netsec .rd-netsec-ok{color:var(--ok)}.rd-netsec .rd-netsec-bad{color:var(--bad)}.rd-netsec .rd-netsec-warn{color:var(--warn)}.rd-netsec .rd-netsec-mute{color:var(--ink-3)}",
    ".rd-netsec .rd-netsec-prompt{border:1.5px solid var(--warn);border-radius:12px;padding:12px;background:color-mix(in oklab,var(--warn) 7%,var(--surface))}",
    ".rd-netsec .rd-netsec-prompt.rd-netsec-idle{border-color:var(--line);background:var(--surface-2);color:var(--ink-3)}",
    ".rd-netsec .rd-netsec-cmd{background:var(--surface);border:1px solid var(--line);border-radius:8px;padding:8px 10px;overflow-wrap:anywhere;white-space:pre-wrap;margin:6px 0}",
    ".rd-netsec .rd-netsec-cmd .rd-netsec-esc{color:var(--bad);font-weight:600}",
    ".rd-netsec .rd-netsec-bar{height:6px;background:var(--surface-2);border-radius:4px;overflow:hidden;margin:8px 0}",
    ".rd-netsec .rd-netsec-bar i{display:block;height:100%;background:var(--warn);width:100%}",
    ".rd-netsec .rd-netsec-row{display:flex;gap:8px;flex-wrap:wrap;align-items:center}",
    ".rd-netsec .rd-netsec-row input[type=text]{flex:1 1 140px;min-width:0}",
    ".rd-netsec .rd-netsec-approve{background:var(--ok);color:var(--surface);border-color:var(--ok);font-weight:600}",
    ".rd-netsec .rd-netsec-deny{background:var(--bad);color:var(--surface);border-color:var(--bad);font-weight:600}",
    ".rd-netsec .rd-netsec-meta{font-size:12.5px;color:var(--ink-2);margin:4px 0}",
    ".rd-netsec ul.rd-netsec-q{list-style:none;margin:0;padding:0;display:grid;gap:5px;max-height:230px;overflow:auto}",
    ".rd-netsec ul.rd-netsec-q li{display:flex;gap:8px;align-items:baseline;justify-content:space-between;border-bottom:1px dashed var(--line);padding:3px 0;min-width:0}",
    ".rd-netsec ul.rd-netsec-q li span.rd-netsec-mono{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;min-width:0;flex:1}",
    ".rd-netsec pre{margin:0;white-space:pre-wrap;overflow-wrap:anywhere;font:12px/1.5 'JetBrains Mono',ui-monospace,monospace}",
    ".rd-netsec .rd-netsec-term{background:var(--surface-2);border-radius:8px;padding:8px 10px;max-height:190px;overflow:auto}",
    ".rd-netsec .rd-netsec-audit{background:var(--surface-2);border-radius:8px;padding:8px 10px;max-height:240px;overflow:auto}",
    ".rd-netsec .rd-netsec-audit div{border-bottom:1px solid var(--line);padding:3px 0;overflow-wrap:anywhere;font:11.5px/1.45 'JetBrains Mono',ui-monospace,monospace}",
    ".rd-netsec .rd-netsec-audit div.rd-netsec-new{background:color-mix(in oklab,var(--warn) 14%,transparent)}",
    ".rd-netsec ol.rd-netsec-pol{margin:0;padding-left:20px;font-size:13px;color:var(--ink-2);display:grid;gap:4px}",
    ".rd-netsec ol.rd-netsec-pol b{color:var(--ink)}",
    ".rd-netsec .rd-netsec-small{font-size:12px;color:var(--ink-3);margin:6px 0 0}",
    ".rd-netsec a.rd-netsec-link,.rd-netsec button.rd-netsec-link{background:none;border:0;padding:0;min-height:0;color:var(--accent);text-decoration:underline;cursor:pointer;font-size:12.5px}",
    ".rd-netsec .rd-netsec-svg{width:100%;height:auto;display:block;max-width:560px;margin:0 auto}",
    ".rd-netsec .rd-netsec-svg .rd-netsec-node{cursor:pointer}",
    ".rd-netsec .rd-netsec-svg .rd-netsec-node rect{fill:var(--surface);stroke:var(--line);stroke-width:1.5}",
    ".rd-netsec .rd-netsec-svg .rd-netsec-node text{fill:var(--ink);font:600 15px Inter,sans-serif;text-anchor:middle;dominant-baseline:central;pointer-events:none}",
    ".rd-netsec .rd-netsec-svg .rd-netsec-node:focus{outline:none}",
    ".rd-netsec .rd-netsec-svg .rd-netsec-node:focus-visible rect{stroke:var(--accent);stroke-width:3}",
    ".rd-netsec .rd-netsec-svg .rd-netsec-node.rd-netsec-src rect{stroke:var(--ink);stroke-width:3;fill:var(--surface-2)}",
    ".rd-netsec .rd-netsec-svg .rd-netsec-node.rd-netsec-dst rect{stroke:var(--ink-2);stroke-width:3;stroke-dasharray:5 3;fill:var(--surface-2)}",
    ".rd-netsec .rd-netsec-svg .rd-netsec-fw rect{fill:var(--ink);stroke:none}",
    ".rd-netsec .rd-netsec-svg .rd-netsec-fw text{fill:var(--bg);font:600 14px Inter,sans-serif;text-anchor:middle;dominant-baseline:central}",
    ".rd-netsec .rd-netsec-svg .rd-netsec-spoke{stroke:var(--line);stroke-width:1.5}",
    ".rd-netsec .rd-netsec-svg .rd-netsec-path{stroke-width:4;fill:none;stroke-linecap:round}",
    ".rd-netsec .rd-netsec-svg .rd-netsec-tag{font:600 11px Inter,sans-serif;text-anchor:middle}",
    ".rd-netsec .rd-netsec-verdict{display:flex;gap:10px;align-items:center;flex-wrap:wrap;margin:4px 0 6px}",
    ".rd-netsec .rd-netsec-big{font:700 17px 'Space Grotesk',sans-serif;padding:3px 12px;border-radius:9px;border:2px solid currentColor}",
    ".rd-netsec table{border-collapse:collapse;width:100%}",
    ".rd-netsec .rd-netsec-trace td{padding:4px 6px;border-bottom:1px solid var(--line);font-size:12.5px;vertical-align:top}",
    ".rd-netsec .rd-netsec-trace tr.rd-netsec-hit td{background:color-mix(in oklab,var(--ink) 8%,transparent);font-weight:600}",
    ".rd-netsec .rd-netsec-trace tr.rd-netsec-skip td{color:var(--ink-3);opacity:.7}",
    ".rd-netsec .rd-netsec-mx{table-layout:fixed;font-size:11px}",
    ".rd-netsec .rd-netsec-mx th{font-weight:600;color:var(--ink-3);padding:2px 0;font-size:10.5px;text-align:center;overflow:hidden}",
    ".rd-netsec .rd-netsec-mx th[scope=row]{text-align:left;padding-right:3px}",
    ".rd-netsec .rd-netsec-mx td{padding:1px}",
    ".rd-netsec .rd-netsec-mx td button{width:100%;min-height:22px;padding:0;border-radius:4px;font-size:11px;font-weight:700;border:1px solid transparent}",
    ".rd-netsec .rd-netsec-mx td button.rd-netsec-a{background:color-mix(in oklab,var(--ok) 22%,var(--surface));color:var(--ok)}",
    ".rd-netsec .rd-netsec-mx td button.rd-netsec-b{background:color-mix(in oklab,var(--bad) 12%,var(--surface));color:var(--bad)}",
    ".rd-netsec .rd-netsec-mx td button.rd-netsec-l{background:var(--surface-2);color:var(--ink-3)}",
    ".rd-netsec .rd-netsec-mx td button.rd-netsec-sel{border-color:var(--ink);box-shadow:inset 0 0 0 1px var(--ink)}",
    ".rd-netsec .rd-netsec-pick{display:grid;gap:8px;grid-template-columns:1fr 1fr}",
    ".rd-netsec .rd-netsec-pick label{display:grid;gap:3px;font-size:12px;color:var(--ink-3);min-width:0}",
    ".rd-netsec .rd-netsec-pick select{width:100%}",
    "@container (max-width:420px){.rd-netsec .rd-netsec-trace td{padding:3px 3px;font-size:12px}}",
    "@container (min-width:560px){.rd-netsec .rd-netsec-pick{grid-template-columns:1fr 1fr 1fr auto;align-items:end}}",
    ".rd-netsec .rd-netsec-hide{display:none}",
    "@media (prefers-reduced-motion:no-preference){.rd-netsec .rd-netsec-bar i{transition:width .1s linear}}"
  ].join("\n");

  function injectStyle() {
    if (document.getElementById("rd-netsec-style")) return;
    var s = document.createElement("style");
    s.id = "rd-netsec-style";
    s.textContent = CSS;
    document.head.appendChild(s);
  }

  function el(tag, attrs, kids) {
    var e = document.createElement(tag);
    if (attrs) for (var k in attrs) {
      if (k === "class") e.className = attrs[k];
      else if (k === "text") e.textContent = attrs[k];
      else if (k.slice(0, 2) === "on") e.addEventListener(k.slice(2), attrs[k]);
      else e.setAttribute(k, attrs[k]);
    }
    (kids || []).forEach(function (c) { if (c != null) e.appendChild(typeof c === "string" ? document.createTextNode(c) : c); });
    return e;
  }
  var SVGNS = "http://www.w3.org/2000/svg";
  function sv(tag, attrs) {
    var e = document.createElementNS(SVGNS, tag);
    for (var k in attrs) e.setAttribute(k, attrs[k]);
    return e;
  }

  /* ------------------------------------------------------------------ */
  /* Mount                                                               */
  /* ------------------------------------------------------------------ */

  window.ResumeDash.registerDemo(10, {
    title: "Gate an AI agent's SSH, then test the segments",
    blurb: "An agent asks to run commands on lab hosts; you approve or deny each one, or let it auto-deny after 60 s, and every decision lands in an append-only audit log. Then pick two network zones and watch the default-deny, first-match firewall decide. The broker logic is ported from the real one; hosts, zones, commands and output are invented example data, and the demo clock can run faster than real time.",
    source: "netsec/scripts/ssh-broker/broker_main.py, broker_common.py, ask_main.py; hardening/opnsense/intervlan-default-deny.py",
    mount: function (container) {
      injectStyle();
      var root = el("div", { class: "rd-netsec" });
      container.appendChild(root);
      var timers = [], timeouts = [], disposed = false;

      root.appendChild(el("p", { class: "rd-netsec-lead" }, [
        el("b", { text: "Technique: " }),
        "human-in-the-loop access control. The agent never holds keys; a broker shows you the exact command (control characters escaped), defaults to No, and logs every event. The network itself is default-deny between segments."
      ]));

      var tabs = el("div", { class: "rd-netsec-tabs", role: "tablist" });
      var tabB = el("button", { class: "rd-netsec-tab", role: "tab", "aria-selected": "true", type: "button", text: "1 \u00b7 Approval broker" });
      var tabS = el("button", { class: "rd-netsec-tab", role: "tab", "aria-selected": "false", type: "button", text: "2 \u00b7 Segmentation explorer" });
      tabs.appendChild(tabB); tabs.appendChild(tabS);
      root.appendChild(tabs);
      var paneB = el("div", { role: "tabpanel" });
      var paneS = el("div", { role: "tabpanel", class: "rd-netsec-hide" });
      root.appendChild(paneB); root.appendChild(paneS);
      function showTab(which) {
        var b = which === "b";
        tabB.setAttribute("aria-selected", String(b)); tabS.setAttribute("aria-selected", String(!b));
        paneB.classList.toggle("rd-netsec-hide", !b); paneS.classList.toggle("rd-netsec-hide", b);
      }
      tabB.addEventListener("click", function () { showTab("b"); });
      tabS.addEventListener("click", function () { showTab("s"); });

      /* ================= Broker pane ================= */

      var S = {
        session: null,           // {hosts, expires, approveAll}
        clock: 0,                // demo seconds
        speed: 4,
        queue: [],               // req/ spool: requests not yet handled
        active: null,            // request currently on the y/N prompt
        all: [],                 // every request, for the agent's list
        scriptIx: 0,
        audit: []
      };
      var TTL_S = 15 * 60;

      // ---- session bar
      var sessCard = el("div", { class: "rd-netsec-card rd-netsec-span" });
      sessCard.appendChild(el("h4", null, ["Broker session", el("small", { text: "sudo -u <broker> ssh-broker --hosts \u2026 --ttl 15m" })]));
      var hostBoxes = {};
      var sessRow = el("div", { class: "rd-netsec-session" });
      sessRow.appendChild(el("span", { class: "rd-netsec-mute", text: "Host allowlist:" }));
      HOSTS.forEach(function (h) {
        var cb = el("input", { type: "checkbox" });
        cb.checked = ["gw-01", "logs-01", "lab-01"].indexOf(h.id) >= 0;
        hostBoxes[h.id] = cb;
        sessRow.appendChild(el("label", { title: h.what + " in " + ZBY[h.zone].name }, [cb, el("span", { class: "rd-netsec-mono", text: h.id })]));
      });
      var aaBox = el("input", { type: "checkbox" });
      sessRow.appendChild(el("label", null, [aaBox, "--approve-all"]));
      sessCard.appendChild(sessRow);
      var sessRow2 = el("div", { class: "rd-netsec-session", style: "margin-top:8px" });
      var sessStatus = el("span", { class: "rd-netsec-pill" });
      var sessBtn = el("button", { type: "button" });
      var speedSel = el("select", { "aria-label": "Demo clock speed" });
      [[1, "1\u00d7 (real 60 s window)"], [4, "4\u00d7 demo clock"], [12, "12\u00d7 demo clock"]].forEach(function (o) {
        var op = el("option", { value: String(o[0]), text: o[1] }); if (o[0] === 4) op.selected = true; speedSel.appendChild(op);
      });
      speedSel.addEventListener("change", function () { S.speed = +speedSel.value; });
      sessRow2.appendChild(sessStatus); sessRow2.appendChild(sessBtn); sessRow2.appendChild(speedSel);
      sessCard.appendChild(sessRow2);
      sessCard.appendChild(el("p", { class: "rd-netsec-small", text: "Allowlist and approve-all are fixed when a session starts, as in the real broker. End the session to change them." }));

      // ---- prompt
      var promptCard = el("div", { class: "rd-netsec-card" });
      promptCard.appendChild(el("h4", null, ["Approver's terminal", el("small", { text: "keys: y / n" })]));
      var promptBox = el("div", { class: "rd-netsec-prompt" });
      promptCard.appendChild(promptBox);

      // ---- agent
      var agentCard = el("div", { class: "rd-netsec-card" });
      agentCard.appendChild(el("h4", null, ["Simulated AI agent", el("small", { text: "ssh-ask <host> '<cmd>'" })]));
      var agentRow = el("div", { class: "rd-netsec-row" });
      var nextBtn = el("button", { type: "button", text: "Agent: send next request" });
      agentRow.appendChild(nextBtn);
      agentCard.appendChild(agentRow);
      var ownRow = el("div", { class: "rd-netsec-row", style: "margin-top:8px" });
      var ownHost = el("select", { "aria-label": "Target host" });
      HOSTS.forEach(function (h) { ownHost.appendChild(el("option", { value: h.id, text: h.id })); });
      var ownCmd = el("input", { type: "text", "aria-label": "Command for the agent to request", placeholder: "type a command, e.g. uptime" });
      var ownBtn = el("button", { type: "button", text: "Request" });
      ownRow.appendChild(ownHost); ownRow.appendChild(ownCmd); ownRow.appendChild(ownBtn);
      agentCard.appendChild(ownRow);
      var qList = el("ul", { class: "rd-netsec-q", "aria-label": "Requests" });
      agentCard.appendChild(el("div", { style: "margin-top:10px" }, [qList]));
      var term = el("pre", { class: "rd-netsec-term", "aria-live": "polite" });
      agentCard.appendChild(el("div", { class: "rd-netsec-meta", style: "margin-top:10px", text: "What the agent sees (example output):" }));
      agentCard.appendChild(term);

      // ---- policy
      var polCard = el("div", { class: "rd-netsec-card" });
      polCard.appendChild(el("h4", { text: "Policy, applied in this order" }));
      var pol = el("ol", { class: "rd-netsec-pol" });
      [
        ["No live session \u2192 ", "the agent fails closed at once (exit 111). Nothing is queued."],
        ["Malformed request ", "(empty command, NUL byte) \u2192 error, never shown for approval."],
        ["Session expired \u2192 ", "answered \u201cexpired\u201d (exit 111)."],
        ["Host not in this session's allowlist \u2192 ", "denied without prompting (reject_host)."],
        ["Display: ", "every control or invisible character escaped (\\n, \\u202e\u2026); over 2000 characters \u2192 rejected, never truncated."],
        ["Human decides: ", "only an explicit Approve runs it. Default is No; " + APPROVAL_TIMEOUT_S + " s with no answer \u2192 denied (exit 112)."],
        ["--approve-all: ", "starting the session is the only gate; every command is still printed and audited."],
        ["Every event ", "is appended as one JSON line (sorted keys) to the audit log, which also goes to the SIEM."]
      ].forEach(function (p) { pol.appendChild(el("li", null, [el("b", { text: p[0] }), p[1]])); });
      polCard.appendChild(pol);
      polCard.appendChild(el("p", { class: "rd-netsec-small", text: "The real broker does no risk scoring. The read / change tags on requests are hints for you, not policy." }));

      // ---- audit
      var auditCard = el("div", { class: "rd-netsec-card rd-netsec-span" });
      auditCard.appendChild(el("h4", null, ["Audit log", el("small", { text: "broker-audit.log \u00b7 append-only, newest last" })]));
      var auditBox = el("div", { class: "rd-netsec-audit", role: "log", "aria-label": "Audit log" });
      auditCard.appendChild(auditBox);
      auditCard.appendChild(el("p", { class: "rd-netsec-small", text: "Same event names and fields as the real log. A timeout is logged as \u201cdenied\u201d, exactly like a No. The optional \u201creason\u201d field is a demo addition." }));

      var grid = el("div", { class: "rd-netsec-grid" });
      grid.appendChild(sessCard);
      var left = el("div", { style: "display:grid;gap:12px;min-width:0" }, [promptCard, agentCard]);
      var right = el("div", { style: "display:grid;gap:12px;min-width:0;align-content:start" }, [polCard]);
      grid.appendChild(left); grid.appendChild(right); grid.appendChild(auditCard);
      paneB.appendChild(grid);

      // ---- broker core
      function now() { return 1794000000 + S.clock; }   // example epoch, demo clock
      function audit(kw) {
        if (kw.ts === undefined) kw.ts = new PyFloat(Math.round(now() * 1000) / 1000);
        var line = pyJson(kw);
        S.audit.push(line);
        var d = el("div", { class: "rd-netsec-new", text: line });
        auditBox.appendChild(d);
        var to = setTimeout(function () { d.classList.remove("rd-netsec-new"); }, 1200);
        timeouts.push(to); if (timeouts.length > 50) timeouts.shift();
        auditBox.scrollTop = auditBox.scrollHeight;
      }
      function sessionLive() { return !!S.session && now() < S.session.expires; }

      function startSession() {
        var hosts = HOSTS.map(function (h) { return h.id; }).filter(function (id) { return hostBoxes[id].checked; });
        if (!hosts.length) { termLine("ssh-broker: error: --hosts must name at least one host"); return; }
        S.session = { hosts: hosts, expires: now() + TTL_S, approveAll: aaBox.checked };
        audit({ event: "session_start", hosts: hosts, ttl_s: new PyFloat(TTL_S), approve_all: aaBox.checked });
        termLine("ssh-broker: session on " + hosts.join(",") + " for 15m" + (aaBox.checked ? " [APPROVE-ALL]" : ""));
        renderSession(); pump();
      }
      function endSession() {
        // main(): finally -> expire_pending -> session_end
        var pending = (S.active ? [S.active] : []).concat(S.queue);
        S.active = null; S.queue = [];
        pending.forEach(function (r) { respond(r, "expired", null); audit({ event: "expired", rid: r.rid }); });
        S.session = null;
        audit({ event: "session_end" });
        renderSession(); renderPrompt(); renderQueue();
      }
      sessBtn.addEventListener("click", function () { sessionLive() ? endSession() : startSession(); });

      function termLine(s) {
        term.textContent += s + "\n";
        var lines = term.textContent.split("\n");
        if (lines.length > 60) term.textContent = lines.slice(-60).join("\n");
        term.scrollTop = term.scrollHeight;
      }

      // ssh-ask side: map the response to what the agent's shell sees.
      function respond(r, status, rc, out, err) {
        r.status = status;
        if (status === "denied") { r.exit = EXIT_DENIED; termLine("$ ssh-ask " + r.host + " '\u2026'  \u2192 [ssh-ask] denied by approver; exit 112"); }
        else if (status === "expired") { r.exit = EXIT_NO_SESSION; termLine("$ ssh-ask " + r.host + " '\u2026'  \u2192 [ssh-ask] session expired before approval; exit 111"); }
        else {
          if (status === "error" && (!rc)) rc = 1;   // write_response: error never carries 0
          r.exit = rc;
          termLine("$ ssh-ask " + r.host + " " + shellQuote(r.cmd));
          if (out) termLine(out);
          if (err) termLine(err);
          termLine("[exit " + rc + "]");
        }
        renderQueue();
      }
      function shellQuote(s) { return "'" + renderCmdPreview(s).replace(/'/g, "'\\''") + "'"; }
      function renderCmdPreview(s) { try { return renderCmd(s); } catch (e) { return s.slice(0, 60) + "\u2026"; } }

      function submit(host, cmd, kind, spec) {
        if (!sessionLive()) {
          termLine("$ ssh-ask " + host + " " + shellQuote(cmd));
          termLine("[ssh-ask] no live broker session; ask the human to start one. exit 111");
          return;
        }
        var r = { rid: newRid(), host: host, cmd: cmd, kind: kind || "custom", spec: spec || null, status: "queued" };
        S.all.push(r); S.queue.push(r);
        renderQueue(); pump();
      }

      // _handle_request, minus the blocking prompt (which is the `active` slot).
      function pump() {
        while (!S.active && S.queue.length) {
          var r = S.queue.shift();
          var cmd = r.cmd, host = r.host;      // read ONCE: what is displayed is what runs
          if (typeof cmd !== "string" || !cmd.trim() || cmd.indexOf("\0") >= 0 || host.indexOf("\0") >= 0) {
            respond(r, "error", 1, "", "[ssh-broker] malformed request");
            audit({ event: "malformed", rid: r.rid });
            continue;
          }
          if (!sessionLive()) {
            respond(r, "expired", null);
            audit({ event: "expired", rid: r.rid, host: host, cmd: cmd });
            continue;
          }
          if (S.session.hosts.indexOf(host) < 0) {
            respond(r, "denied", null);
            audit({ event: "reject_host", rid: r.rid, host: host, cmd: cmd });
            continue;
          }
          var display;
          try {
            display = "[" + renderCmd(host) + "] $ " + renderCmd(cmd);
            if (display.length > MAX_RENDER) throw new Error("approval display exceeds limit");
          } catch (e) {
            respond(r, "error", 1, "", "[ssh-broker] approval display exceeds " + MAX_RENDER + " characters; submit a shorter command");
            audit({ event: "reject_display", rid: r.rid, host: host, command_chars: cmd.length, display_limit: MAX_RENDER });
            continue;
          }
          r.display = display;
          if (S.session.approveAll) {
            termLine("AUTO-APPROVE " + display);
            execute(r);
            continue;
          }
          r.status = "prompt";
          r.deadline = S.clock + APPROVAL_TIMEOUT_S;   // absolute clock, fixed once
          S.active = r;
        }
        renderPrompt(); renderQueue();
      }

      function execute(r, approvedBy) {
        if (!sessionLive()) {   // re-check after approval
          respond(r, "expired", null);
          audit({ event: "expired", rid: r.rid, host: r.host, cmd: r.cmd });
          return;
        }
        var zone = HBY[r.host] ? HBY[r.host].zone : null;
        var net = zone ? evaluate(BROKER_ZONE, zone, "admin", false) : { allowed: false };
        var sp = r.spec, rc, out = "", err = "";
        if (!net.allowed) { rc = 255; err = "ssh: connect to host " + r.host + " port 22: Connection timed out"; }
        else if (sp) { rc = sp.rc; out = sp.out || ""; err = sp.err || ""; }
        else { rc = 0; out = "(example output for: " + renderCmdPreview(r.cmd) + ")"; }
        var ms = 180 + Math.floor(Math.random() * 600);
        respond(r, "approved", rc, out, err);
        audit({ event: "executed", rid: r.rid, host: r.host, cmd: r.cmd, status: "approved", exit_code: rc, duration_ms: ms });
        void approvedBy;
      }

      function decide(ok, reason) {
        var r = S.active; if (!r) return;
        S.active = null;
        if (ok) execute(r, "human");
        else {
          respond(r, "denied", null);
          var ev = { event: "denied", rid: r.rid, host: r.host, cmd: r.cmd };
          if (reason) ev.reason = reason;
          audit(ev);
        }
        pump();
      }

      // ---- rendering
      function renderSession() {
        var live = sessionLive();
        sessStatus.className = "rd-netsec-pill " + (live ? "rd-netsec-ok" : "rd-netsec-mute");
        if (live) {
          var left = Math.max(0, S.session.expires - now());
          sessStatus.textContent = "live \u00b7 TTL " + Math.floor(left / 60) + ":" + ("0" + Math.floor(left % 60)).slice(-2) + (S.session.approveAll ? " \u00b7 APPROVE-ALL" : "");
        } else sessStatus.textContent = "no session";
        sessBtn.textContent = live ? "End session (Ctrl-C)" : "Start session";
        Object.keys(hostBoxes).forEach(function (k) { hostBoxes[k].disabled = live; });
        aaBox.disabled = live;
      }

      function escSpans(display) {
        // highlight escape sequences produced by render_cmd so tricks are visible
        var frag = document.createDocumentFragment();
        var re = /\\(?:\\|n|t|r|x[0-9a-f]{2}|u[0-9a-f]{4}|U[0-9a-f]{8})/g, last = 0, m;
        while ((m = re.exec(display))) {
          if (m.index > last) frag.appendChild(document.createTextNode(display.slice(last, m.index)));
          frag.appendChild(m[0] === "\\\\" ? document.createTextNode(m[0]) : el("span", { class: "rd-netsec-esc", text: m[0] }));
          last = m.index + m[0].length;
        }
        if (last < display.length) frag.appendChild(document.createTextNode(display.slice(last)));
        return frag;
      }

      var pEls = null;
      function renderPrompt() {
        promptBox.textContent = "";
        pEls = null;
        var r = S.active;
        if (!r) {
          promptBox.className = "rd-netsec-prompt rd-netsec-idle";
          promptBox.appendChild(el("div", { text: sessionLive() ? "Waiting for requests\u2026 Ask the agent for one." : "No session. Start one to let the agent ask for anything." }));
          return;
        }
        promptBox.className = "rd-netsec-prompt";
        var h = HBY[r.host], zone = h ? h.zone : null;
        var net = zone ? evaluate(BROKER_ZONE, zone, "admin", false) : null;
        promptBox.appendChild(el("div", { class: "rd-netsec-row", style: "justify-content:space-between" }, [
          el("span", { class: "rd-netsec-meta" }, ["request ", el("span", { class: "rd-netsec-mono", text: r.rid })]),
          r.kind === "custom" ? null : el("span", { class: "rd-netsec-pill " + (r.kind === "read" ? "rd-netsec-ok" : "rd-netsec-bad"), text: (r.kind === "read" ? "read-only" : "changes state") + " (hint)" })
        ]));
        var cmdBox = el("div", { class: "rd-netsec-cmd rd-netsec-mono" });
        cmdBox.appendChild(escSpans(r.display));
        promptBox.appendChild(cmdBox);
        if (/\\(?:n|t|r|x|u|U)/.test(r.display.replace(/\\\\/g, ""))) {
          promptBox.appendChild(el("div", { class: "rd-netsec-meta rd-netsec-bad", text: "Hidden characters escaped: a terminal would have shown something different from what would run." }));
        }
        if (net) {
          var pathLine = el("div", { class: "rd-netsec-meta" }, [
            "Network path " + ZBY[BROKER_ZONE].name + " \u2192 " + ZBY[zone].name + ": ",
            el("b", { class: net.allowed ? "rd-netsec-ok" : "rd-netsec-bad", text: net.allowed ? "allowed" : "blocked" }), " ",
            el("button", { type: "button", class: "rd-netsec-link", text: "show in explorer", onclick: function () { linkToExplorer(BROKER_ZONE, zone, "admin"); } })
          ]);
          promptBox.appendChild(pathLine);
        }
        var bar = el("div", { class: "rd-netsec-bar" }, [el("i")]);
        var cd = el("div", { class: "rd-netsec-meta", "aria-live": "off" });
        promptBox.appendChild(bar); promptBox.appendChild(cd);
        promptBox.appendChild(el("div", { class: "rd-netsec-mono", style: "margin:2px 0 8px", text: "approve? [y/N]" }));
        var reason = el("input", { type: "text", "aria-label": "Optional reason", placeholder: "reason (optional)" });
        var yes = el("button", { type: "button", class: "rd-netsec-approve", text: "Approve (y)", onclick: function () { decide(true); } });
        var no = el("button", { type: "button", class: "rd-netsec-deny", text: "Deny (N)", onclick: function () { decide(false, reason.value.trim()); } });
        reason.addEventListener("keydown", function (e) { if (e.key === "Enter") { e.preventDefault(); decide(false, reason.value.trim()); } });
        promptBox.appendChild(el("div", { class: "rd-netsec-row" }, [no, yes, reason]));
        pEls = { bar: bar.firstChild, cd: cd };
        tickPrompt();
      }
      function tickPrompt() {
        if (!pEls || !S.active) return;
        var left = Math.max(0, S.active.deadline - S.clock);
        pEls.bar.style.width = (100 * left / APPROVAL_TIMEOUT_S).toFixed(1) + "%";
        pEls.cd.textContent = "Auto-deny in " + Math.ceil(left) + " s" + (S.speed > 1 ? " (demo clock " + S.speed + "\u00d7)" : "");
      }

      function statusPill(r) {
        var map = {
          queued: ["queued", "rd-netsec-mute"], prompt: ["awaiting you", "rd-netsec-warn"],
          approved: ["ran \u00b7 exit " + r.exit, r.exit === 0 ? "rd-netsec-ok" : "rd-netsec-warn"],
          denied: ["denied \u00b7 112", "rd-netsec-bad"], expired: ["expired \u00b7 111", "rd-netsec-mute"],
          error: ["error \u00b7 exit " + r.exit, "rd-netsec-bad"]
        };
        var m = map[r.status] || [r.status, ""];
        return el("span", { class: "rd-netsec-pill " + m[1], text: m[0] });
      }
      function renderQueue() {
        qList.textContent = "";
        var items = S.all.slice(-12).reverse();
        if (!items.length) qList.appendChild(el("li", { class: "rd-netsec-mute", text: "No requests yet." }));
        items.forEach(function (r) {
          qList.appendChild(el("li", null, [
            el("span", { class: "rd-netsec-mono", title: renderCmdPreview(r.cmd), text: "[" + r.host + "] " + renderCmdPreview(r.cmd) }),
            statusPill(r)
          ]));
        });
        nextBtn.disabled = !sessionLive();
        ownBtn.disabled = false;
      }

      nextBtn.addEventListener("click", function () {
        var s = SCRIPT[S.scriptIx % SCRIPT.length]; S.scriptIx++;
        submit(s.host, s.cmd, s.kind, s);
      });
      function ownSubmit() {
        var c = ownCmd.value;
        submit(ownHost.value, c, "custom", null);
        ownCmd.value = "";
      }
      ownBtn.addEventListener("click", ownSubmit);
      ownCmd.addEventListener("keydown", function (e) { if (e.key === "Enter") { e.preventDefault(); ownSubmit(); } });

      function onKey(e) {
        if (!S.active || paneB.classList.contains("rd-netsec-hide")) return;
        var t = e.target;
        if (t && (t.tagName === "INPUT" || t.tagName === "SELECT" || t.tagName === "TEXTAREA")) return;
        if (e.key === "y" || e.key === "Y") { e.preventDefault(); decide(true); }
        else if (e.key === "n" || e.key === "N") { e.preventDefault(); decide(false); }
      }
      root.addEventListener("keydown", onKey);

      // ---- clock (pauses while the tab is hidden)
      var last = performance.now();
      function onVis() { last = performance.now(); }
      document.addEventListener("visibilitychange", onVis);
      timers.push(setInterval(function () {
        if (disposed) return;
        var t = performance.now(), dt = (t - last) / 1000; last = t;
        if (document.hidden) return;
        S.clock += Math.min(dt, 0.5) * S.speed;
        if (S.session && !sessionLive()) { endSession(); return; }
        if (S.active && S.clock >= S.active.deadline) {
          termLine("(no answer within " + APPROVAL_TIMEOUT_S + " s: DENIED)");
          decide(false);   // prompt_approval returns False on timeout -> "denied"
          return;
        }
        tickPrompt();
        renderSession();
      }, 100));

      // Opening state: a live session with a few requests already in the spool.
      startSession();
      for (var i = 0; i < 3; i++) nextBtn.click();

      /* ================= Segmentation pane ================= */

      var X = { src: "trusted", dst: "cameras", svc: "video", mis: false, nextPick: "src" };

      paneS.appendChild(el("p", { class: "rd-netsec-lead", text: "Eight example segments behind one firewall. Pick a source, a destination and a service, or click the diagram (clicks alternate source / destination) or a matrix cell. Rules on the source interface are read top to bottom and the first match wins; anything unmatched is dropped." }));

      var pick = el("div", { class: "rd-netsec-pick" });
      function mkSel(label, opts, val, onch) {
        var s = el("select");
        opts.forEach(function (o) { var op = el("option", { value: o.id, text: o.name }); if (o.id === val) op.selected = true; s.appendChild(op); });
        s.addEventListener("change", function () { onch(s.value); });
        pick.appendChild(el("label", null, [label, s]));
        return s;
      }
      var srcSel = mkSel("Source", ZONES, X.src, function (v) { X.src = v; X.nextPick = "dst"; renderX(); });
      var dstSel = mkSel("Destination", ZONES, X.dst, function (v) { X.dst = v; X.nextPick = "src"; renderX(); });
      var svcSel = mkSel("Service", SERVICES, X.svc, function (v) { X.svc = v; renderX(); });
      var swapBtn = el("button", { type: "button", text: "Swap \u21c4", onclick: function () { var t = X.src; X.src = X.dst; X.dst = t; renderX(); } });
      pick.appendChild(swapBtn);

      var misBox = el("input", { type: "checkbox" });
      misBox.addEventListener("change", function () { X.mis = misBox.checked; renderX(); });
      var misRow = el("label", { class: "rd-netsec-meta", style: "display:flex;gap:6px;align-items:center;margin:8px 0;cursor:pointer" }, [misBox, "What if the isolation block sat above the allowlist? (a classic rule-order mistake)"]);

      var diagCard = el("div", { class: "rd-netsec-card" });
      var svg = sv("svg", { viewBox: "0 0 460 330", class: "rd-netsec-svg", role: "group", "aria-label": "Network zones around the firewall" });
      diagCard.appendChild(svg);
      var hint = el("p", { class: "rd-netsec-small", style: "text-align:center" });
      diagCard.appendChild(hint);

      var resCard = el("div", { class: "rd-netsec-card" });
      var mxCard = el("div", { class: "rd-netsec-card rd-netsec-span" });

      var sgrid = el("div", { class: "rd-netsec-grid" });
      var top = el("div", { class: "rd-netsec-card rd-netsec-span" }, [pick, misRow]);
      sgrid.appendChild(top); sgrid.appendChild(diagCard); sgrid.appendChild(resCard); sgrid.appendChild(mxCard);
      paneS.appendChild(sgrid);

      // geometry
      var CX = 230, CY = 165, RX = 175, RY = 128, NW = 104, NH = 32;
      var POS = {};
      ZONES.forEach(function (z, i) {
        var a = -Math.PI / 2 + i * (2 * Math.PI / ZONES.length);
        POS[z.id] = { x: CX + RX * Math.cos(a), y: CY + RY * Math.sin(a) };
      });
      var gSpokes = sv("g", {}), gPath = sv("g", {}), gNodes = sv("g", {});
      svg.appendChild(gSpokes); svg.appendChild(gPath); svg.appendChild(gNodes);
      ZONES.forEach(function (z) {
        gSpokes.appendChild(sv("line", { class: "rd-netsec-spoke", x1: CX, y1: CY, x2: POS[z.id].x, y2: POS[z.id].y }));
      });
      var fw = sv("g", { class: "rd-netsec-fw" });
      fw.appendChild(sv("rect", { x: CX - 50, y: CY - 18, width: 100, height: 36, rx: 8 }));
      var fwt = sv("text", { x: CX, y: CY }); fwt.textContent = "Firewall"; fw.appendChild(fwt);
      var nodeEls = {};
      ZONES.forEach(function (z) {
        var p = POS[z.id];
        var g = sv("g", { class: "rd-netsec-node", tabindex: "0", role: "button", "aria-label": z.name + (z.note ? ": " + z.note : "") });
        var t0 = sv("title", {}); t0.textContent = z.note || "Outside the firewall"; g.appendChild(t0);
        g.appendChild(sv("rect", { x: p.x - NW / 2, y: p.y - NH / 2, width: NW, height: NH, rx: 8 }));
        var tx = sv("text", { x: p.x, y: p.y }); tx.textContent = z.name; g.appendChild(tx);
        function act() {
          if (X.nextPick === "src") { X.src = z.id; X.nextPick = "dst"; } else { X.dst = z.id; X.nextPick = "src"; }
          renderX();
        }
        g.addEventListener("click", act);
        g.addEventListener("keydown", function (e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); act(); } });
        gNodes.appendChild(g); nodeEls[z.id] = g;
      });
      svg.appendChild(fw);

      function edgePoint(id) {   // point on the node rect border facing the firewall
        var p = POS[id], dx = CX - p.x, dy = CY - p.y;
        var s = Math.min(Math.abs((NW / 2) / (dx || 1e-6)), Math.abs((NH / 2) / (dy || 1e-6)));
        return { x: p.x + dx * s, y: p.y + dy * s };
      }

      function renderX() {
        srcSel.value = X.src; dstSel.value = X.dst; svcSel.value = X.svc;
        var res = evaluate(X.src, X.dst, X.svc, X.mis);
        // diagram
        ZONES.forEach(function (z) {
          nodeEls[z.id].classList.toggle("rd-netsec-src", z.id === X.src);
          nodeEls[z.id].classList.toggle("rd-netsec-dst", z.id === X.dst);
          nodeEls[z.id].setAttribute("aria-pressed", String(z.id === X.src || z.id === X.dst));
        });
        while (gPath.firstChild) gPath.removeChild(gPath.firstChild);
        var col = res.allowed ? "var(--ok)" : "var(--bad)";
        if (X.src !== X.dst) {
          var a = edgePoint(X.src), b = edgePoint(X.dst);
          gPath.appendChild(sv("path", { class: "rd-netsec-path", stroke: col, d: "M" + a.x + " " + a.y + " L" + CX + " " + CY + (res.allowed ? " L" + b.x + " " + b.y : "") }));
          if (!res.allowed) {
            // stub toward the destination, then an X at the firewall
            var mx = CX + (b.x - CX) * 0.32, my = CY + (b.y - CY) * 0.32;
            gPath.appendChild(sv("path", { class: "rd-netsec-path", stroke: col, "stroke-dasharray": "3 6", d: "M" + CX + " " + CY + " L" + mx + " " + my }));
            var xs = 9;
            gPath.appendChild(sv("path", { class: "rd-netsec-path", stroke: col, d: "M" + (mx - xs) + " " + (my - xs) + " L" + (mx + xs) + " " + (my + xs) + " M" + (mx + xs) + " " + (my - xs) + " L" + (mx - xs) + " " + (my + xs) }));
          }
        }
        hint.textContent = "Next click on the diagram sets the " + (X.nextPick === "src" ? "source" : "destination") + ".";

        // verdict + trace
        resCard.textContent = "";
        resCard.appendChild(el("h4", null, ["Verdict", el("small", { text: "rules on the " + ZBY[X.src].name + " interface" })]));
        resCard.appendChild(el("div", { class: "rd-netsec-verdict" }, [
          el("span", { class: "rd-netsec-big " + (res.allowed ? "rd-netsec-ok" : "rd-netsec-bad"), text: res.allowed ? "ALLOWED" : "BLOCKED" }),
          el("span", { class: "rd-netsec-meta", text: ZBY[X.src].name + " \u2192 " + ZBY[X.dst].name + " \u00b7 " + SERVICES.filter(function (s) { return s.id === X.svc; })[0].name })
        ]));
        resCard.appendChild(el("p", { class: "rd-netsec-meta", style: "margin:0 0 8px", text: res.why }));
        if (res.trace.length || res.implicit) {
          var tb = el("tbody");
          res.trace.forEach(function (t, i) {
            var r = t.rule, verdict = r.kind === "block" ? "block" : "pass";
            tb.appendChild(el("tr", { class: t.match ? "rd-netsec-hit" : (t.skipped ? "rd-netsec-skip" : "") }, [
              el("td", { class: "rd-netsec-mono", text: String(i + 1) }),
              el("td", { class: verdict === "pass" ? "rd-netsec-ok" : "rd-netsec-bad", text: verdict }),
              el("td", { text: r.label + (r.svc !== "*" ? " [" + r.svc + "]" : "") }),
              el("td", { class: "rd-netsec-mute", text: t.match ? "\u2190 match" : (t.skipped ? "not reached" : "no match") })
            ]));
          });
          tb.appendChild(el("tr", { class: res.implicit ? "rd-netsec-hit" : "rd-netsec-skip" }, [
            el("td", { class: "rd-netsec-mono", text: "\u2014" }), el("td", { class: "rd-netsec-bad", text: "block" }),
            el("td", { text: "implicit default deny" }), el("td", { class: "rd-netsec-mute", text: res.implicit ? "\u2190 match" : "not reached" })
          ]));
          resCard.appendChild(el("table", { class: "rd-netsec-trace" }, [tb]));
        }
        resCard.appendChild(el("p", { class: "rd-netsec-small", text: "Example policy modelled on the real design's shape; names and rules are invented. Replies to an allowed flow return through the state table." }));

        // matrix for the chosen service
        mxCard.textContent = "";
        mxCard.appendChild(el("h4", null, ["Whole matrix for this service", el("small", { text: "rows: source \u00b7 columns: destination" })]));
        var thead = el("tr", null, [el("th", { scope: "col", text: "" })]);
        ZONES.forEach(function (z) { thead.appendChild(el("th", { scope: "col", title: z.name, text: z.ab })); });
        var tbody = el("tbody");
        ZONES.forEach(function (s) {
          var tr = el("tr", null, [el("th", { scope: "row", title: s.name, text: s.ab })]);
          ZONES.forEach(function (d) {
            var r = evaluate(s.id, d.id, X.svc, X.mis);
            var cls = r.local ? "rd-netsec-l" : (r.allowed ? "rd-netsec-a" : "rd-netsec-b");
            if (s.id === X.src && d.id === X.dst) cls += " rd-netsec-sel";
            tr.appendChild(el("td", null, [el("button", {
              type: "button", class: cls, title: s.name + " \u2192 " + d.name + ": " + (r.local ? "same segment" : r.allowed ? "allowed" : "blocked"),
              "aria-label": s.name + " to " + d.name + ": " + (r.local ? "same segment" : r.allowed ? "allowed" : "blocked"),
              text: r.local ? "\u00b7" : (r.allowed ? "\u2713" : "\u00d7"),
              onclick: function () { X.src = s.id; X.dst = d.id; renderX(); }
            })]));
          });
          tbody.appendChild(tr);
        });
        mxCard.appendChild(el("table", { class: "rd-netsec-mx" }, [el("thead", null, [thead]), tbody]));
        mxCard.appendChild(el("p", { class: "rd-netsec-small", text: "\u2713 allowed \u00b7 \u00d7 blocked \u00b7 \u00b7 same segment. Switch the service above to see the matrix change; almost everything is \u00d7, which is the point." }));
      }

      function linkToExplorer(src, dst, svc) {
        X.src = src; X.dst = dst; X.svc = svc; X.nextPick = "src";
        renderX(); showTab("s"); tabS.focus();
      }

      renderX();
      renderSession(); renderPrompt(); renderQueue();

      return function cleanup() {
        disposed = true;
        timers.forEach(clearInterval);
        timeouts.forEach(clearTimeout);
        document.removeEventListener("visibilitychange", onVis);
        root.removeEventListener("keydown", onKey);
        if (root.parentNode) root.parentNode.removeChild(root);
      };
    }
  });
})();
