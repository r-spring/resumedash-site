/*
 * MCP tool console: what an AI assistant gets back when it calls two real MCP servers.
 *
 * TouchDesigner MCP (@bottobot/td-mcp, bottobot/touchdesigner-mcp-server):
 *   search_operators, get_operator, list_operators and compare_operators run here, in the browser.
 *   Their logic is ported from wiki/operator-data-manager.js (performDirectSearch, getOperator,
 *   listOperators, formatOperatorResponse, _levenshtein), wiki/utils/version-filter.js and the tool
 *   modules tools/search_operators.js, tools/get_operator.js, tools/list_operators.js and
 *   tools/compare_operators.js. Data: td-data.js, generated from wiki/data/processed/*.json and
 *   wiki/data/versions/*.json. Every other TD tool shows a response recorded from its real handler.
 *
 * Defense MCP (defense-mcp-server, src/tools/*.ts): tools and actions are the real registrations;
 *   the example outputs were captured by calling the real handlers with command execution stubbed,
 *   so they are example output and nothing is executed.
 */
(function () {
  "use strict";
  var SLUG = "mcp-servers";
  var P = "rd-" + SLUG;

  var CSS = [
    ".P{container-type:inline-size;font-size:14px;color:var(--ink)}",
    ".P *{box-sizing:border-box}",
    ".P button,.P input,.P select,.P textarea{font:inherit;color:inherit}",
    ".P :focus-visible{outline:2px solid var(--c,var(--accent));outline-offset:2px}",
    ".P .note{margin:0 0 10px;color:var(--ink-2);font-size:13px}",
    ".P .note b{color:var(--ink)}",
    ".P .srv{display:flex;gap:6px;flex-wrap:wrap;margin-bottom:10px}",
    ".P .srv button{flex:1 1 200px;text-align:left;border:1px solid var(--line);background:var(--surface-2);border-radius:10px;padding:8px 12px;cursor:pointer;line-height:1.3}",
    ".P .srv button[aria-pressed=true]{border-color:var(--c,var(--accent));background:var(--surface);box-shadow:inset 3px 0 0 var(--c,var(--accent))}",
    ".P .srv small{display:block;color:var(--ink-3);font-size:12px}",
    ".P .find{display:flex;gap:8px;align-items:center;margin-bottom:10px;flex-wrap:wrap}",
    ".P .find label{font-weight:600;font-size:13px}",
    ".P .find input{flex:1 1 180px;min-width:0;padding:8px 10px;border:1px solid var(--line);border-radius:8px;background:var(--surface)}",
    ".P .find .cnt{font-size:12px;color:var(--ink-3)}",
    ".P .grid{display:grid;grid-template-columns:1fr;gap:12px}",
    ".P .list{border:1px solid var(--line);border-radius:10px;background:var(--surface);max-height:210px;overflow:auto;padding:4px}",
    "@container (min-width:640px){.P .grid{grid-template-columns:230px minmax(0,1fr)}.P .list{max-height:760px;align-self:start}}",
    ".P .grp{font-size:11px;text-transform:uppercase;letter-spacing:.06em;color:var(--ink-3);padding:8px 8px 4px}",
    ".P .tool{display:block;width:100%;text-align:left;border:0;background:none;border-radius:7px;padding:5px 8px;cursor:pointer;font-family:'JetBrains Mono',ui-monospace,monospace;font-size:12.5px;line-height:1.35;overflow-wrap:anywhere}",
    ".P .tool:hover{background:var(--surface-2)}",
    ".P .tool[aria-pressed=true]{background:var(--surface-2);box-shadow:inset 3px 0 0 var(--c,var(--accent));font-weight:600}",
    ".P .tool .t{display:block;font-family:Inter,system-ui,sans-serif;font-size:11.5px;color:var(--ink-3);font-weight:400}",
    ".P .main{min-width:0}",
    ".P h4{font-family:'JetBrains Mono',ui-monospace,monospace;font-size:16px;margin:0 0 2px;overflow-wrap:anywhere}",
    ".P .desc{margin:0 0 8px;color:var(--ink-2);font-size:13.5px}",
    ".P .badges{display:flex;flex-wrap:wrap;gap:6px;margin-bottom:8px}",
    ".P .bdg{font-size:11.5px;border:1px solid var(--line);border-radius:999px;padding:2px 8px;color:var(--ink-2);background:var(--surface-2)}",
    ".P .bdg.live{border-color:var(--c,var(--accent));color:var(--ink)}",
    ".P .bdg.warn{border-style:dashed}",
    ".P .acts{display:flex;flex-wrap:wrap;gap:4px;margin:0 0 8px}",
    ".P .acts button{font-family:'JetBrains Mono',ui-monospace,monospace;font-size:11.5px;border:1px solid var(--line);background:var(--surface);border-radius:6px;padding:2px 6px;cursor:pointer}",
    ".P .acts button[aria-pressed=true]{border-color:var(--c,var(--accent));background:var(--surface-2)}",
    ".P .ex{display:flex;flex-wrap:wrap;gap:6px;align-items:center;margin:0 0 8px;font-size:12.5px;color:var(--ink-3)}",
    ".P .ex button{border:1px dashed var(--c,var(--accent));background:none;border-radius:999px;padding:3px 10px;cursor:pointer;font-size:12px;color:var(--ink)}",
    ".P form{border:1px solid var(--line);border-radius:10px;background:var(--surface);padding:10px;display:grid;grid-template-columns:1fr;gap:8px}",
    "@container (min-width:520px){.P form .flds{display:grid;grid-template-columns:1fr 1fr;gap:8px 12px}}",
    ".P .flds{display:grid;gap:8px}",
    ".P .fld{display:flex;flex-direction:column;gap:2px;min-width:0}",
    ".P .fld>span{font-family:'JetBrains Mono',ui-monospace,monospace;font-size:12px}",
    ".P .fld>span i{font-style:normal;color:var(--accent)}",
    ".P .fld small{font-size:11.5px;color:var(--ink-3);line-height:1.3}",
    ".P .fld input,.P .fld select,.P .fld textarea{width:100%;min-width:0;padding:6px 8px;border:1px solid var(--line);border-radius:7px;background:var(--bg)}",
    ".P details.more summary{cursor:pointer;font-size:12.5px;color:var(--ink-2)}",
    ".P details.more .flds{margin-top:8px}",
    ".P .row{display:flex;gap:8px;align-items:center;flex-wrap:wrap}",
    ".P .call{border:0;border-radius:8px;padding:8px 18px;background:var(--c,var(--accent));color:var(--surface);font-weight:600;cursor:pointer}",
    ".P .row small{color:var(--ink-3);font-size:12px}",
    ".P .io{display:grid;gap:10px;margin-top:12px}",
    ".P .pane{border:1px solid var(--line);border-radius:10px;overflow:hidden;background:var(--surface)}",
    ".P .ph{display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;padding:6px 10px;background:var(--surface-2);font-size:12.5px;font-weight:600}",
    ".P .ph .tabs{display:flex;gap:4px}",
    ".P .ph .tabs button{border:1px solid var(--line);background:var(--surface);border-radius:6px;padding:1px 8px;font-size:12px;cursor:pointer;font-weight:400}",
    ".P .ph .tabs button[aria-pressed=true]{border-color:var(--c,var(--accent))}",
    ".P pre{margin:0;padding:10px;font-family:'JetBrains Mono',ui-monospace,monospace;font-size:12px;line-height:1.5;white-space:pre-wrap;overflow-wrap:anywhere;max-height:420px;overflow:auto}",
    ".P pre.req{max-height:220px}",
    ".P .lbl{padding:7px 10px;font-size:12.5px;border-bottom:1px solid var(--line);color:var(--ink-2)}",
    ".P .lbl.ex{border-left:3px dashed var(--c,var(--accent));color:var(--ink);font-weight:600;display:block;margin:0}",
    ".P .lbl.err{color:var(--accent)}",
    ".P .probe{padding:7px 10px;font-size:12px;color:var(--ink-3);border-top:1px solid var(--line)}",
    ".P .probe code{font-family:'JetBrains Mono',ui-monospace,monospace;font-size:11.5px}",
    ".P details.schema{margin:8px 0 0;font-size:12.5px}",
    ".P details.schema summary{cursor:pointer;color:var(--ink-2)}",
    ".P details.schema pre{border:1px solid var(--line);border-radius:8px;margin-top:6px;max-height:260px;background:var(--surface)}",
    ".P .skill{margin:12px 0 0;font-size:12.5px;color:var(--ink-3)}"
  ].join("\n").replace(/\.P/g, "." + P);

  function injectStyle() {
    if (document.getElementById(P + "-style")) return;
    var s = document.createElement("style");
    s.id = P + "-style";
    s.textContent = CSS;
    document.head.appendChild(s);
  }

  function el(tag, attrs, kids) {
    var e = document.createElement(tag);
    if (attrs) for (var k in attrs) {
      if (attrs[k] == null) continue;
      if (k === "text") e.textContent = attrs[k];
      else if (k === "cls") e.className = attrs[k];
      else e.setAttribute(k, attrs[k]);
    }
    (kids || []).forEach(function (c) { if (c != null) e.appendChild(typeof c === "string" ? document.createTextNode(c) : c); });
    return e;
  }

  /* ------------------------------------------------------------------ *
   * TouchDesigner MCP: browser port of the operator data manager.
   * ------------------------------------------------------------------ */
  function TDEngine(D) {
    var entries = [];           // insertion order like the server's Map (sorted by file name)
    var byName = new Map();     // this.operators: name.toLowerCase() -> entry
    var cats = new Set();
    D.ops.forEach(function (r) {
      var det = D.detail[r[0]] || null;
      var e = {
        id: r[0], name: r[1], displayName: r[2] || r[1], category: r[3], subcategory: r[4],
        description: r[5], keywords: r[6], paramCount: r[7], url: r[8], lastUpdated: r[9] || null,
        detailed: !!det, parameters: det ? det.parameters : null,
        summary: det && det.summary || "", tips: det && det.tips || [],
        warnings: det && det.warnings || [], codeExamples: det && det.codeExamples || [],
        pythonExamples: det && det.pythonExamples || [], expressions: det && det.expressions || [],
        tags: det && det.tags || [], paramsVerified: det ? det.paramsVerified : undefined
      };
      entries.push(e); byName.set(e.name.toLowerCase(), e); cats.add(e.category);
    });
    this.entries = entries;
    this.detailedCount = entries.filter(function (e) { return e.detailed; }).length;
    this.byName = byName;
    this.categories = Array.from(cats).sort();
    this.versions = D.versions;
    this.compat = D.compat;
  }

  // wiki/operator-data-manager.js  _levenshtein()
  function levenshtein(a, b) {
    if (a === b) return 0;
    if (a.length === 0) return b.length;
    if (b.length === 0) return a.length;
    var dp = Array.from({ length: b.length + 1 }, function (_, i) { return i; });
    for (var j = 1; j <= a.length; j++) {
      var prev = j;
      for (var i = 1; i <= b.length; i++) {
        var curr = a[j - 1] === b[i - 1] ? dp[i - 1] : 1 + Math.min(dp[i - 1], dp[i], prev);
        dp[i - 1] = prev;
        prev = curr;
      }
      dp[b.length] = prev;
    }
    return dp[b.length];
  }

  // wiki/operator-data-manager.js  performDirectSearch()
  TDEngine.prototype.search = function (query, options) {
    options = options || {};
    var category = options.category || null, subcategory = options.subcategory || null;
    var parameter_search = !!options.parameter_search, limit = options.limit == null ? 20 : options.limit;
    if (!query || query.trim() === "") return { results: [], total: 0 };
    var terms = query.toLowerCase().trim().split(/\s+/).filter(Boolean);
    var results = [];
    this.entries.forEach(function (entry) {
      if (category && entry.category !== category.toUpperCase()) return;
      if (subcategory && entry.subcategory !== subcategory) return;
      var total = 0, all = true, matches = [];
      function has(f, c) { return matches.some(function (m) { return m.field === f && (c === undefined || m.content === c); }); }
      for (var t = 0; t < terms.length; t++) {
        var term = terms[t], s = 0;
        var nameLower = (entry.name || "").toLowerCase();
        if (nameLower.indexOf(term) !== -1) {
          s += 100;
          if (nameLower === term) s += 50;
          if (nameLower.indexOf(term) === 0) s += 25;
          if (!has("name")) matches.push({ field: "name", content: entry.name });
        }
        var dn = (entry.displayName || "").toLowerCase();
        if (dn.indexOf(term) !== -1) {
          s += 90;
          if (dn.indexOf(term) === 0) s += 20;
          if (!has("displayName")) matches.push({ field: "displayName", content: entry.displayName });
        }
        if (entry.description && entry.description.toLowerCase().indexOf(term) !== -1) {
          s += 50;
          if (!has("description")) matches.push({ field: "description", content: entry.description.substring(0, 100) });
        }
        if (entry.keywords && Array.isArray(entry.keywords)) {
          for (var k = 0; k < entry.keywords.length; k++) {
            var kw = entry.keywords[k];
            if (kw.toLowerCase().indexOf(term) !== -1) {
              s += 30;
              if (!has("keywords", kw)) matches.push({ field: "keywords", content: kw });
              break;
            }
          }
        }
        // Parameter detail is bundled for the detailed subset only.
        if (parameter_search && entry.parameters && Array.isArray(entry.parameters)) {
          entry.parameters.forEach(function (p) {
            var pn = (p.name || "").toLowerCase(), pd = (p.description || "").toLowerCase();
            if (pn.indexOf(term) !== -1) { s += 20; if (!has("parameter", p.name)) matches.push({ field: "parameter", content: p.name }); }
            else if (pd.indexOf(term) !== -1) { s += 10; if (!has("parameter", p.name)) matches.push({ field: "parameter", content: p.name }); }
          });
        }
        if (s === 0 && term.length > 4) {
          var toks = nameLower.split(/[\s_-]+/);
          for (var q = 0; q < toks.length; q++) {
            if (levenshtein(term, toks[q]) <= 1) {
              s += 40;
              if (!has("name")) matches.push({ field: "name", content: entry.name });
              break;
            }
          }
        }
        if (s === 0) { all = false; break; }
        total += s;
      }
      if (all && total > 0) results.push({ entry: entry, id: entry.id, name: entry.name, category: entry.category, score: total, relevanceScore: total, matches: matches });
    });
    results.sort(function (a, b) { return b.score - a.score; });
    var n = results.length;
    return { results: limit > 0 ? results.slice(0, limit) : results, total: n };
  };

  // operator-data-manager.js getOperator(): exact name first, then best search hit
  TDEngine.prototype.getOperator = function (name) {
    var exact = this.byName.get(String(name).toLowerCase());
    if (exact) return exact;
    var r = this.search(String(name), { limit: 1 });
    return r.results.length ? r.results[0].entry : null;
  };

  // wiki/utils/version-filter.js
  function normalizeVersion(version) {
    if (version === null || version === undefined) return null;
    var v = String(version).trim().toLowerCase();
    v = v.replace(/^touch\s*designer\s*/i, "").replace(/^td\s*/i, "").trim();
    if (v === "099" || v === "99") return "099";
    if (/^\d{4}\.\d{4,6}$/.test(v)) return String(version).trim();
    if (v === "experimental" || v === "latest-experimental" || v === "latest_experimental") return "experimental";
    var m = v.match(/^(\d{4})/);
    if (m && ["2019", "2020", "2021", "2022", "2023", "2025"].indexOf(m[1]) !== -1) return m[1];
    return null;
  }
  TDEngine.prototype.versionIndex = function (version) {
    var id = normalizeVersion(version);
    return id ? this.versions.versionOrder.indexOf(id) : -1;
  };
  TDEngine.prototype.versionInfo = function (version) {
    var id = normalizeVersion(version);
    if (!id) return null;
    return this.versions.versions.filter(function (v) { return v.id === id; })[0] || null;
  };
  TDEngine.prototype.compatInfo = function (opId) {
    if (!opId) return null;
    return this.compat[opId.toLowerCase().replace(/[\s-]/g, "_")] || null;
  };
  TDEngine.prototype.filterByVersion = function (items, version) {
    var self = this, target = this.versionIndex(version);
    if (!version || !items.length || target === -1) return items;
    return items.filter(function (item) {
      var e = item.entry || item;
      var opId = e.id || (e.name ? e.name.toLowerCase().replace(/[\s-]/g, "_") : "");
      if (!opId) return true;
      var rec = self.compat[opId.toLowerCase().replace(/[\s-]/g, "_")];
      if (!rec) return true;
      if (rec.removedIn) { var ri = self.versionIndex(rec.removedIn); if (ri !== -1 && target >= ri) return false; }
      if (rec.addedIn) { var ai = self.versionIndex(rec.addedIn); if (ai !== -1 && target < ai) return false; }
      return true;
    });
  };

  var VALID_CATEGORIES = ["CHOP", "DAT", "SOP", "TOP", "MAT", "COMP", "POP"];
  var NOT_BUNDLED = "> *[browser demo] Parameter detail for this operator is not bundled in the demo; the real server returns all of them.*\n\n";

  // tools/search_operators.js handler
  function tdSearchOperators(eng, a) {
    var query = a.query, category = a.category, subcategory = a.subcategory;
    var searchType = a.type || "fuzzy", parameter_search = !!a.parameter_search, show_details = !!a.show_details;
    var limit = a.limit == null ? 20 : a.limit, version = a.version;
    if (category) {
      var norm = category.trim().toUpperCase();
      if (VALID_CATEGORIES.indexOf(norm) === -1) {
        return { content: [{ type: "text", text: "Unknown category \"" + category + "\".\n\nValid operator families are: " + VALID_CATEGORIES.join(", ") + ".\n\nExample: search_operators({ query: \"" + query + "\", category: \"CHOP\" })" }] };
      }
      category = norm;
    }
    var displayLimit = Math.min(Math.max(limit, 1), 50);
    var all = eng.search(query, { category: category, subcategory: subcategory, parameter_search: parameter_search, limit: 0 }).results;
    var ql = String(query).toLowerCase().trim();
    if (searchType === "exact") {
      all = all.filter(function (r) { var n = (r.entry.name || "").toLowerCase(), d = (r.entry.displayName || "").toLowerCase(); return n === ql || d === ql || n.indexOf(ql) !== -1 || d.indexOf(ql) !== -1; });
    } else if (searchType === "tag") {
      all = all.filter(function (r) {
        var tags = (r.entry.tags || []).map(function (t) { return t.toLowerCase(); }), kws = (r.entry.keywords || []).map(function (k) { return k.toLowerCase(); });
        return tags.some(function (t) { return t.indexOf(ql) !== -1; }) || kws.some(function (k) { return k.indexOf(ql) !== -1; });
      });
    }
    var cv = version ? normalizeVersion(version) : null;
    if (cv) all = eng.filterByVersion(all, cv);
    var totalMatches = all.length, facets = {};
    all.forEach(function (r) { if (r.category) facets[r.category] = (facets[r.category] || 0) + 1; });
    var shown = all.slice(0, displayLimit);
    var text = "# Search Results for \"" + query + "\"\n";
    var filters = [];
    if (category) filters.push("Category: " + category);
    if (subcategory) filters.push("Subcategory: " + subcategory);
    if (searchType && searchType !== "fuzzy") filters.push("Search type: " + searchType);
    if (parameter_search) filters.push("Parameter search enabled");
    if (cv) filters.push("TD Version: " + cv);
    if (filters.length) text += "**Filters:** " + filters.join(" | ") + "\n";
    text += "\n";
    if (totalMatches === 0) {
      text += "No operators found matching \"" + query + "\".\n\n**Search Tips:**\n- Try a broader search term\n- Remove category/subcategory filters\n- Enable parameter search (parameter_search: true)\n- Check spelling; fuzzy matching tolerates 1-character typos\n- Valid categories: " + VALID_CATEGORIES.join(", ") + "\n";
    } else {
      text += "Found **" + totalMatches + "** operator" + (totalMatches === 1 ? "" : "s");
      if (shown.length < totalMatches) text += " (showing top " + shown.length + ")";
      text += ":\n\n";
      shown.forEach(function (r, i) {
        var op = r.entry;
        text += "## " + (i + 1) + ". " + (op.displayName || op.name) + "\n**Category:** " + op.category;
        if (op.subcategory) text += " | **Subcategory:** " + op.subcategory;
        text += " | **Relevance:** " + Math.round(r.relevanceScore) + "\n\n";
        var desc = op.description || op.summary || "No description available.";
        text += (desc.length > 200 ? desc.substring(0, 200) + "..." : desc) + "\n\n";
        if (show_details) {
          if (op.paramCount > 0) {
            text += "**Parameters:** " + op.paramCount + " total\n";
            var pm = r.matches.filter(function (m) { return m.field === "parameter"; });
            if (parameter_search && pm.length) text += "Matching params: " + pm.map(function (m) { return m.content; }).join(", ") + "\n";
            text += "\n";
          }
          if (op.keywords && op.keywords.length) {
            text += "**Keywords:** " + op.keywords.slice(0, 5).join(", ");
            if (op.keywords.length > 5) text += " and " + (op.keywords.length - 5) + " more";
            text += "\n\n";
          }
          var tips = (op.tips || []).filter(function (t) { return t.toLowerCase().indexOf(String(query).toLowerCase()) !== -1; }).slice(0, 2);
          if (tips.length) {
            text += "**Related Tips:**\n";
            tips.forEach(function (t) { text += "- " + t.substring(0, 150) + (t.length > 150 ? "..." : "") + "\n"; });
            text += "\n";
          }
          if (r.matches.length) {
            var uf = []; r.matches.forEach(function (m) { if (uf.indexOf(m.field) === -1) uf.push(m.field); });
            text += "**Matches found in:** " + uf.join(", ") + "\n";
          }
        }
        text += "---\n\n";
      });
      if (totalMatches > displayLimit) text += "*...and " + (totalMatches - displayLimit) + " more results. Use limit parameter or add filters to narrow results.*\n\n";
      text += "## Search Statistics\n- Total matches (totalResults): **" + totalMatches + "**\n- Displayed: " + shown.length + "\n- Search type: " + searchType + "\n";
      var fk = Object.keys(facets);
      if (fk.length) text += "- Results by category: " + fk.map(function (k) { return [k, facets[k]]; }).sort(function (x, y) { return y[1] - x[1]; }).map(function (x) { return x[0] + " (" + x[1] + ")"; }).join(", ") + "\n";
    }
    return { content: [{ type: "text", text: text }], _meta: { totalResults: totalMatches, displayed: shown.length, searchType: searchType, limit: displayLimit } };
  }

  // tools/get_operator.js handler (+ formatOperatorResponse)
  function tdGetOperator(eng, a) {
    var show_examples = a.show_examples !== false, show_tips = a.show_tips !== false;
    var op = eng.getOperator(a.name);
    if (!op) return { content: [{ type: "text", text: "Operator '" + a.name + "' not found. Try searching with 'search_operators' tool." }] };
    var text = "# " + (op.displayName || op.name) + "\n**Category:** " + op.category + " | **Subcategory:** " + (op.subcategory || "General") + "\n";
    if (op.url) text += "**Docs:** " + op.url + "\n";
    text += "\n";
    if (a.version) {
      var cv = normalizeVersion(a.version);
      if (cv) {
        var ci = eng.compatInfo(op.id || (op.name || "").toLowerCase().replace(/[\s-]/g, "_")), vi = eng.versionInfo(cv);
        text += "## Version Compatibility (TD " + cv + ")\n";
        if (vi) text += "**Target version:** " + vi.label + " — Python " + vi.pythonVersion + "\n";
        if (ci) {
          text += "**Availability:** " + (ci.addedIn ? "Added in TD " + ci.addedIn : "Available since early releases") + "\n";
          if (ci.removedIn) text += "**Removed in:** TD " + ci.removedIn + "\n";
          var ti = eng.versionIndex(cv), ai = ci.addedIn ? eng.versionIndex(ci.addedIn) : 0;
          if (ai > ti) text += "**Warning:** This operator was not available in TD " + cv + ". It was introduced in TD " + ci.addedIn + ".\n";
          else text += "**Status:** Compatible with TD " + cv + ".\n";
          if (ci.changedIn && ci.changedIn.length) {
            var rel = ci.changedIn.filter(function (c) { return parseInt(c.version) <= parseInt(cv === "099" ? "99" : cv); });
            if (rel.length) { text += "**Changes up to TD " + cv + ":**\n"; rel.forEach(function (c) { text += "  - TD " + c.version + ": " + c.change + "\n"; }); }
          }
          if (ci.notes) text += "**Notes:** " + ci.notes + "\n";
        } else {
          text += "Compatibility data not available for this operator — it is likely available in all versions.\n";
        }
        text += "\n";
      }
    }
    text += "## Description\n" + (op.description || op.summary || "No description available.") + "\n\n";
    if (!op.detailed) {
      text += "## Parameters (" + op.paramCount + " total)\n\n" + NOT_BUNDLED;
    } else if (op.parameters.length) {
      text += "## Parameters (" + op.parameters.length + " total)\n\n";
      if (op.paramsVerified === false) text += "> *Note: parameter data for this operator is pending re-verification against the latest TouchDesigner docs.*\n\n";
      var groups = {}, order = [];
      op.parameters.forEach(function (p) {
        var g = p.group || p.page || "Common";   // formatOperatorResponse: page = page || group || ''
        if (!groups[g]) { groups[g] = []; order.push(g); }
        groups[g].push(p);
      });
      order.forEach(function (g) {
        text += "### " + g + "\n";
        groups[g].forEach(function (p) {
          text += "• **" + p.name + "**";
          var label = p.label || p.name;
          if (label && label !== p.name) text += " (" + label + ")";
          text += " (" + (p.type || "Unknown") + ")";
          text += ": " + (p.description || "No description");
          // As in the server: formatOperatorResponse drops minValue/maxValue, so this branch always runs.
          text += " [Range: ∞ to ∞]";
          if (p.defaultValue !== null && p.defaultValue !== undefined) text += " (Default: " + p.defaultValue + ")";
          if (p.units) text += " (" + p.units + ")";
          if (p.menuItems && p.menuItems.length) text += "\n  Options: " + p.menuItems.join(", ");
          text += "\n";
        });
        text += "\n";
      });
    } else {
      text += "## Parameters\nNo parameters documented.\n\n";
    }
    // (formatOperatorResponse does not pass `usage` through, so the server never prints a Usage section)
    function exs(title, list, lang, fb) {
      if (!show_examples || !list || !list.length) return;
      text += "## " + title + "\n";
      list.forEach(function (e, i) {
        text += "### " + (e.title || fb + " " + (i + 1)) + "\n```" + (lang === null ? (e.language || "text") : lang) + "\n" + e.code + "\n```\n";
        if (e.description) text += e.description + "\n";
        text += "\n";
      });
    }
    exs("Code Examples", op.codeExamples, null, "Example");
    exs("Python Examples", op.pythonExamples, "python", "Python Example");
    exs("Expression Examples", op.expressions, "", "Expression");
    if (show_tips && op.tips.length) { text += "## Tips & Notes\n"; op.tips.forEach(function (t) { text += "💡 " + t + "\n\n"; }); }
    if (show_tips && op.warnings.length) { text += "## Warnings\n"; op.warnings.forEach(function (w) { text += "⚠️ " + w + "\n\n"; }); }
    if (op.keywords && op.keywords.length) text += "## Keywords\n" + op.keywords.join(", ") + "\n\n";
    text += "---\n*Data source: TouchDesigner HTM documentation";
    if (op.lastUpdated) text += " (updated " + new Date(op.lastUpdated).toLocaleDateString("en-US") + ")";
    if (op.paramCount) text += " | " + op.paramCount + " parameters documented";
    text += "*\n";
    return { content: [{ type: "text", text: text }] };
  }

  // tools/list_operators.js handler (+ listOperators)
  function tdListOperators(eng, a) {
    var category = a.category ? a.category.toUpperCase() : null;
    var ops = eng.entries.filter(function (e) { return !category || e.category === category; }).slice().sort(function (x, y) { return x.name.localeCompare(y.name); });
    if (!ops.length) {
      var t = a.category ? "No operators found in category '" + a.category + "'." : "No operators found.";
      t += "\n\n**Available categories:** " + eng.categories.join(", ");
      return { content: [{ type: "text", text: t }] };
    }
    var text = "# TouchDesigner Operators\n\nFound **" + ops.length + "** operators";
    if (a.category) text += " in **" + a.category.toUpperCase() + "** category";
    text += ":\n\n";
    var grouped = {}, order = [];
    ops.forEach(function (o) { var s = o.subcategory || "General"; if (!grouped[s]) { grouped[s] = []; order.push(s); } grouped[s].push(o); });
    order.forEach(function (s) {
      if (order.length > 1) text += "## " + s + "\n";
      grouped[s].forEach(function (o) {
        text += "• **" + o.name + "**";
        if (o.description) text += " - " + (o.description.length > 100 ? o.description.substring(0, 100) + "..." : o.description);
        if (o.paramCount) text += " (" + o.paramCount + " params)";
        text += "\n";
      });
      text += "\n";
    });
    text += "## Available Categories\n" + eng.categories.map(function (c) { return "• " + c; }).join("\n") + "\n";
    return { content: [{ type: "text", text: text }] };
  }

  // tools/compare_operators.js handler
  function tdCompareOperators(eng, a) {
    var A = eng.getOperator(a.operator_a), B = eng.getOperator(a.operator_b), errs = [];
    if (!A) errs.push("Operator '" + a.operator_a + "' not found.");
    if (!B) errs.push("Operator '" + a.operator_b + "' not found.");
    if (errs.length) return { content: [{ type: "text", text: errs.join("\n") + "\n\nUse 'search_operators' to find the correct operator name." }] };
    var nA = A.displayName || A.name, nB = B.displayName || B.name;
    var t = "# Operator Comparison: " + nA + " vs " + nB + "\n\n## Overview\n\n";
    t += "| Property | " + nA + " | " + nB + " |\n|----------|" + "-".repeat(nA.length + 2) + "|" + "-".repeat(nB.length + 2) + "|\n";
    t += "| **Category** | " + A.category + " | " + B.category + " |\n| **Subcategory** | " + (A.subcategory || "General") + " | " + (B.subcategory || "General") + " |\n";
    t += "| **Parameters** | " + A.paramCount + " | " + B.paramCount + " |\n";
    if (A.keywords || B.keywords) t += "| **Keywords** | " + (A.keywords ? A.keywords.slice(0, 5).join(", ") : "None") + " | " + (B.keywords ? B.keywords.slice(0, 5).join(", ") : "None") + " |\n";
    t += "\n## Descriptions\n\n";
    [[nA, A], [nB, B]].forEach(function (x) {
      var d = x[1].description || x[1].summary || "No description available.";
      t += "### " + x[0] + "\n" + (d.length > 300 ? d.substring(0, 300) + "..." : d) + "\n\n";
    });
    if (a.compare_parameters !== false && (A.paramCount > 0 || B.paramCount > 0)) {
      t += "## Parameter Comparison\n\n";
      if (!A.detailed || !B.detailed) {
        t += NOT_BUNDLED;
      } else {
        var mA = new Map(A.parameters.map(function (p) { return [p.name, p]; })), mB = new Map(B.parameters.map(function (p) { return [p.name, p]; }));
        var shared = [], onlyA = [], onlyB = [];
        mA.forEach(function (p, n) { if (mB.has(n)) shared.push(n); else onlyA.push(p); });
        mB.forEach(function (p, n) { if (!mA.has(n)) onlyB.push(p); });
        if (shared.length) {
          t += "### Shared Parameters (" + shared.length + ")\n";
          shared.slice(0, 20).forEach(function (n) { t += "- **" + n + "**\n"; });
          if (shared.length > 20) t += "- *...and " + (shared.length - 20) + " more shared parameters*\n";
          t += "\n";
        }
        [[nA, onlyA], [nB, onlyB]].forEach(function (x) {
          if (!x[1].length) return;
          t += "### Unique to " + x[0] + " (" + x[1].length + ")\n";
          x[1].slice(0, 15).forEach(function (p) {
            t += "- **" + p.name + "** (" + (p.type || "Unknown") + ")";
            if (p.description && p.description.length < 100) t += ": " + p.description;
            t += "\n";
          });
          if (x[1].length > 15) t += "- *...and " + (x[1].length - 15) + " more*\n";
          t += "\n";
        });
      }
    }
    t += "## When to Use\n\n";
    [[nA, A], [nB, B]].forEach(function (x) {
      t += "**" + x[0] + ":** Best when you need " + (x[1].subcategory || x[1].category) + "-type processing";
      if (x[1].keywords && x[1].keywords.length) t += " for " + x[1].keywords.slice(0, 3).join(", ");
      t += ".\n\n";
    });
    t += "---\n*Use 'get_operator' for full details on either operator, or 'get_operator_examples' for code examples.*\n";
    return { content: [{ type: "text", text: t }] };
  }

  var TD_PORTED = { search_operators: tdSearchOperators, get_operator: tdGetOperator, list_operators: tdListOperators, compare_operators: tdCompareOperators };
  var TD_DEFAULT_ARGS = {
    search_operators: { query: "noise" }, get_operator: { name: "Noise CHOP" },
    list_operators: { category: "MAT" }, compare_operators: { operator_a: "Blur TOP", operator_b: "Level TOP" }
  };
  var TD_EXAMPLES = {
    search_operators: [["typo: blurr", { query: "blurr", category: "TOP", show_details: true }], ["audio, TD 2019", { query: "audio", category: "CHOP", version: "2019", limit: 5 }], ["bad category", { query: "noise", category: "XYZ" }]],
    get_operator: [["Level TOP for TD 2019", { name: "Level TOP", version: "2019", show_examples: false }], ["fuzzy: lfo", { name: "lfo" }]],
    list_operators: [["all POPs", { category: "POP" }]],
    compare_operators: [["Noise CHOP vs LFO CHOP", { operator_a: "Noise CHOP", operator_b: "LFO CHOP" }]]
  };

  /* ------------------------------------------------------------------ *
   * Argument handling shared by both servers
   * ------------------------------------------------------------------ */
  function cleanArgs(args, schema) {
    var out = {}, props = (schema && schema.properties) || {};
    Object.keys(args).forEach(function (k) {
      var v = args[k];
      if (v === undefined || v === "" || v === null) return;
      if (props[k] && props[k].default !== undefined && JSON.stringify(props[k].default) === JSON.stringify(v)) return;
      out[k] = v;
    });
    return out;
  }
  function canon(o) {
    if (Array.isArray(o)) return "[" + o.map(canon).join(",") + "]";
    if (o && typeof o === "object") return "{" + Object.keys(o).sort().map(function (k) { return JSON.stringify(k) + ":" + canon(o[k]); }).join(",") + "}";
    return JSON.stringify(o);
  }

  /* ------------------------------------------------------------------ */
  function mount(container, ctx) {
    injectStyle();
    var alive = true, timers = [];
    var root = el("div", { cls: P });
    root.appendChild(el("p", { cls: "note", text: "Loading tool definitions and operator data…" }));
    container.appendChild(root);

    Promise.all([ctx.loadScript("tools-data.js"), ctx.loadScript("td-data.js")]).then(function () {
      if (!alive) return;
      build(window.RD_DATA_mcp_servers_tools, new TDEngine(window.RD_DATA_mcp_servers_td));
    }).catch(function (e) {
      if (!alive) return;
      root.textContent = "Could not load demo data: " + e.message;
    });

    function build(T, eng) {
      root.textContent = "";
      var rpcId = 0;
      var state = { server: "td", tool: null, resView: "text" };
      var tdTools = T.td.tools, defTools = T.def.tools;
      var totalActions = defTools.reduce(function (n, t) { var a = t.inputSchema.properties.action; return n + (a && a.enum ? a.enum.length : 0); }, 0);
      var tdKnowledge = tdTools.filter(function (t) { return t.name.indexOf("td_") !== 0; }), tdLive = tdTools.filter(function (t) { return t.name.indexOf("td_") === 0; });

      // server switch
      var srvBtns = {};
      var srv = el("div", { cls: "srv", role: "group", "aria-label": "MCP server" });
      [["td", T.td.package, tdTools.length + " tools · " + eng.entries.length + " operators indexed"],
       ["def", T.def.package, defTools.length + " tools · " + totalActions + " actions · dry-run by default"]].forEach(function (s) {
        var b = el("button", { type: "button", "aria-pressed": "false" }, [el("span", { cls: "mono", text: s[1] }), el("small", { text: s[2] })]);
        b.addEventListener("click", function () { selectServer(s[0]); });
        srvBtns[s[0]] = b; srv.appendChild(b);
      });
      root.appendChild(srv);

      // instant operator finder (TouchDesigner)
      var findInput = el("input", { type: "search", id: P + "-find", value: "noise", autocomplete: "off", spellcheck: "false", placeholder: "e.g. blur, audio spectrum, feedbak" });
      var findCnt = el("span", { cls: "cnt" });
      var find = el("div", { cls: "find" }, [el("label", { "for": P + "-find", text: "Find an operator" }), findInput, findCnt]);
      root.appendChild(find);
      var findTimer = null;
      findInput.addEventListener("input", function () {
        clearTimeout(findTimer);
        findTimer = setTimeout(function () {
          if (!alive) return;
          var q = findInput.value.trim();
          if (state.server !== "td") selectServer("td", true);
          selectTool("search_operators", q ? { query: q, limit: 10 } : { query: "" }, !!q);
        }, 120);
        timers.push(findTimer);
      });

      var grid = el("div", { cls: "grid" });
      var list = el("div", { cls: "list", role: "group", "aria-label": "Tools" });
      var main = el("div", { cls: "main" });
      grid.appendChild(list); grid.appendChild(main);
      root.appendChild(grid);
      root.appendChild(el("p", { cls: "skill", text: "Technique: MCP tool design. Each tool is a JSON-Schema contract the model fills in; answers come from a bundled knowledge base with ranked, typo-tolerant lookup, and anything that touches a system is dry-run by default." }));

      function toolDefs() { return state.server === "td" ? tdTools : defTools; }
      function findTool(n) { return toolDefs().filter(function (t) { return t.name === n; })[0]; }

      function renderList() {
        list.textContent = "";
        function add(t, sub) {
          var b = el("button", { type: "button", cls: "tool", "aria-pressed": String(state.tool === t.name), "data-tool": t.name }, [t.name, el("span", { cls: "t", text: sub })]);
          b.addEventListener("click", function () { selectTool(t.name, null, true); });
          list.appendChild(b);
        }
        if (state.server === "td") {
          list.appendChild(el("div", { cls: "grp", text: "Knowledge · " + tdKnowledge.length }));
          tdKnowledge.forEach(function (t) { add(t, TD_PORTED[t.name] ? "runs in browser" : "recorded response"); });
          list.appendChild(el("div", { cls: "grp", text: "Live control (experimental) · " + tdLive.length }));
          tdLive.forEach(function (t) { add(t, "needs TouchDesigner"); });
        } else {
          list.appendChild(el("div", { cls: "grp", text: defTools.length + " tools · " + totalActions + " actions" }));
          defTools.forEach(function (t) {
            var n = t.inputSchema.properties.action ? t.inputSchema.properties.action.enum.length : 0;
            add(t, n + " actions" + (t.annotations && t.annotations.readOnlyHint ? " · read-only" : "") + ((T.def.examples[t.name] || []).length ? " · examples" : ""));
          });
        }
      }

      function selectServer(s, quiet) {
        state.server = s;
        Object.keys(srvBtns).forEach(function (k) { srvBtns[k].setAttribute("aria-pressed", String(k === s)); });
        find.style.display = s === "td" ? "" : "none";
        if (quiet) return;
        if (s === "td") selectTool("search_operators", { query: findInput.value.trim() || "noise", limit: 10 }, true);
        else selectTool("firewall", T.def.examples.firewall[0].args, true);
      }

      // ---------- tool detail + form ----------
      var form, fields, resultBox, reqPre;
      function selectTool(name, args, autoCall) {
        state.tool = name;
        var def = findTool(name);
        renderList();
        var btn = list.querySelector('[data-tool="' + name + '"]');
        if (btn && autoCall && btn.scrollIntoView && list.scrollHeight > list.clientHeight) {
          var top = btn.offsetTop - list.offsetTop;
          if (top < list.scrollTop || top > list.scrollTop + list.clientHeight - 30) list.scrollTop = top - 30;
        }
        if (!args) args = defaultArgs(def);
        renderMain(def, args);
        if (autoCall) doCall();
      }

      function defaultArgs(def) {
        if (state.server === "td") {
          if (TD_DEFAULT_ARGS[def.name]) return TD_DEFAULT_ARGS[def.name];
          var r = T.td.recorded[def.name];
          return r && r.length ? r[0].args : {};
        }
        var ex = T.def.examples[def.name];
        if (ex && ex.length) return ex[0].args;
        var a = def.inputSchema.properties.action;
        return a && a.enum ? { action: a.enum[0] } : {};
      }

      function kind(def) {
        if (state.server === "def") return "def";
        if (TD_PORTED[def.name]) return "ported";
        return "recorded";
      }

      function renderMain(def, args) {
        main.textContent = "";
        var k = kind(def);
        main.appendChild(el("h4", { text: def.name }));
        main.appendChild(el("p", { cls: "desc", text: def.description }));
        var badges = el("div", { cls: "badges" });
        if (k === "ported") {
          badges.appendChild(el("span", { cls: "bdg live", text: "Runs in your browser: ported matching logic" }));
          badges.appendChild(el("span", { cls: "bdg", text: eng.entries.length + " of 661 operators indexed · full parameters for " + eng.detailedCount }));
        } else if (k === "recorded") {
          badges.appendChild(el("span", { cls: "bdg", text: def.name.indexOf("td_") === 0 ? "Live control: drives a running TouchDesigner over HTTP" : "Recorded from the real handler" }));
        } else {
          var an = def.annotations || {};
          badges.appendChild(el("span", { cls: "bdg warn", text: "Example output, nothing is executed" }));
          badges.appendChild(el("span", { cls: "bdg", text: an.readOnlyHint ? "readOnlyHint: true" : "destructiveHint: " + String(!!an.destructiveHint) }));
          if (def.inputSchema.properties.dry_run) badges.appendChild(el("span", { cls: "bdg live", text: def.inputSchema.properties.dry_run.default !== undefined ? "dry_run defaults to " + String(def.inputSchema.properties.dry_run.default) : "dry_run omitted: server default is dry-run (DEFENSE_MCP_DRY_RUN)" }));
        }
        main.appendChild(badges);

        // action chips for defense tools
        var actionSel = null;
        if (k === "def" && def.inputSchema.properties.action) {
          var acts = el("div", { cls: "acts", role: "group", "aria-label": "Actions" });
          def.inputSchema.properties.action.enum.forEach(function (a) {
            var b = el("button", { type: "button", "aria-pressed": String(args.action === a), text: a });
            b.addEventListener("click", function () {
              if (actionSel) { actionSel.value = a; Array.prototype.forEach.call(acts.children, function (c) { c.setAttribute("aria-pressed", String(c.textContent === a)); }); }
            });
            acts.appendChild(b);
          });
          main.appendChild(acts);
        }

        // examples
        var exList = [];
        if (k === "ported") exList = [["default", TD_DEFAULT_ARGS[def.name]]].concat(TD_EXAMPLES[def.name] || []);
        else if (k === "recorded") exList = (T.td.recorded[def.name] || []).map(function (r) { return [argLabel(r.args), r.args]; });
        else exList = (T.def.examples[def.name] || []).map(function (r) { return [exampleLabel(r), r.args]; });
        if (exList.length) {
          var ex = el("div", { cls: "ex" }, [el("span", { text: k === "ported" ? "Try:" : "Recorded calls:" })]);
          exList.forEach(function (e) {
            var b = el("button", { type: "button", text: e[0] });
            b.addEventListener("click", function () { selectTool(def.name, e[1], true); });
            ex.appendChild(b);
          });
          main.appendChild(ex);
        }

        // form generated from the tool's input schema
        form = el("form", { novalidate: "novalidate" });
        fields = {};
        var props = def.inputSchema.properties || {}, req = def.inputSchema.required || [];
        var keys = Object.keys(props);
        var primary = keys, extra = [];
        if (keys.length > 4) {
          primary = keys.filter(function (n) { return req.indexOf(n) !== -1 || n === "dry_run" || args[n] !== undefined; });
          extra = keys.filter(function (n) { return primary.indexOf(n) === -1; });
        }
        var flds = el("div", { cls: "flds" });
        primary.forEach(function (n) { flds.appendChild(field(n, props[n], req.indexOf(n) !== -1, args[n])); });
        if (!keys.length) flds.appendChild(el("small", { text: "This tool takes no arguments." }));
        form.appendChild(flds);
        if (extra.length) {
          var more = el("details", { cls: "more" }, [el("summary", { text: "More arguments (" + extra.length + ")" })]);
          var f2 = el("div", { cls: "flds" });
          extra.forEach(function (n) { f2.appendChild(field(n, props[n], false, args[n])); });
          more.appendChild(f2); form.appendChild(more);
        }
        if (fields.action && fields.action.tagName === "SELECT") actionSel = fields.action;
        var callBtn = el("button", { type: "submit", cls: "call", text: "Call" });
        form.appendChild(el("div", { cls: "row" }, [callBtn, el("small", { text: "Sends tools/call with these arguments" })]));
        form.addEventListener("submit", function (ev) { ev.preventDefault(); doCall(); });
        main.appendChild(form);

        main.appendChild(el("details", { cls: "schema" }, [
          el("summary", { text: "Tool definition as the model sees it (tools/list)" }),
          el("pre", { text: JSON.stringify({ name: def.name, title: def.title, description: def.description, inputSchema: def.inputSchema, annotations: def.annotations || undefined }, null, 2) })
        ]));

        // request / response panes
        reqPre = el("pre", { cls: "req" });
        resultBox = el("div");
        var io = el("div", { cls: "io" }, [
          el("div", { cls: "pane" }, [el("div", { cls: "ph" }, [el("span", { text: "Request → server" })]), reqPre]),
          el("div", { cls: "pane", "aria-live": "polite" }, [resultBox])
        ]);
        main.appendChild(io);
      }

      function argLabel(a) {
        var k = Object.keys(a);
        if (!k.length) return "no arguments";
        var s = k.map(function (x) { return x + ": " + (typeof a[x] === "string" ? a[x] : JSON.stringify(a[x])); }).join(", ");
        return s.length > 48 ? s.slice(0, 46) + "…" : s;
      }
      function exampleLabel(r) {
        var a = r.args, s = a.action;
        var txt = r.result && r.result.content && r.result.content[0] ? r.result.content[0].text : "";
        if (r.result && r.result.isError) s += /^Error: Refusing/.test(txt) ? " · refused" : " · rejected";
        else s += " · dry-run";
        if (a.port) s += " · port " + a.port;
        else if (a.key) s += " · " + a.key;
        else if (a.username) s += " · " + a.username;
        else if (a.device) s += " · " + a.device;
        else if (a.service) s += " · " + a.service;
        else if (a.sudoers_content) s += " · NOPASSWD: ALL";
        else if (a.policy) s += " · " + a.chain + " " + a.policy;
        return s;
      }

      function field(name, sch, required, val) {
        var id = P + "-f-" + name;
        var label = el("span", {}, [name, required ? el("i", { text: " *" }) : null, sch.type ? " · " + sch.type : ""]);
        var input;
        if (sch.enum) {
          input = el("select", { id: id });
          if (!required) input.appendChild(el("option", { value: "", text: sch.default !== undefined ? "(default: " + sch.default + ")" : "(omit)" }));
          sch.enum.forEach(function (v) { input.appendChild(el("option", { value: v, text: v })); });
          input.value = val !== undefined ? String(val) : (required ? sch.enum[0] : "");
        } else if (sch.type === "boolean") {
          input = el("select", { id: id });
          input.appendChild(el("option", { value: "", text: sch.default !== undefined ? "(default: " + sch.default + ")" : "(omit)" }));
          input.appendChild(el("option", { value: "true", text: "true" }));
          input.appendChild(el("option", { value: "false", text: "false" }));
          input.value = val === true ? "true" : val === false ? "false" : "";
        } else if (sch.type === "object" || (sch.type === "array" && sch.items && sch.items.type === "object")) {
          input = el("textarea", { id: id, rows: "2", placeholder: "JSON" });
          input.value = val !== undefined ? JSON.stringify(val) : "";
        } else {
          var isNum = sch.type === "number" || sch.type === "integer";
          input = el("input", { id: id, type: isNum ? "number" : "text", step: sch.type === "integer" ? "1" : "any", placeholder: sch.default !== undefined ? "default: " + sch.default : (sch.type === "array" ? "comma,separated" : ""), autocomplete: "off", spellcheck: "false" });
          input.value = val === undefined ? "" : Array.isArray(val) ? val.join(",") : String(val);
          if (name === "code") { input = el("textarea", { id: id, rows: "2" }); input.value = val || ""; }
        }
        fields[name] = input;
        input._sch = sch;
        var desc = sch.description ? el("small", { text: sch.description.length > 180 ? sch.description.slice(0, 178) + "…" : sch.description }) : null;
        return el("label", { cls: "fld", "for": id }, [label, input, desc]);
      }

      function readArgs() {
        var out = {}, bad = [];
        Object.keys(fields).forEach(function (n) {
          var inp = fields[n], s = inp._sch, v = inp.value;
          if (v === "") return;
          if (s.type === "boolean") out[n] = v === "true";
          else if (s.type === "number" || s.type === "integer") { var num = Number(v); if (isNaN(num)) bad.push(n); else out[n] = num; }
          else if (s.type === "array" && !(s.items && s.items.type === "object")) out[n] = v.split(",").map(function (x) { return x.trim(); }).filter(Boolean).map(function (x) { return s.items && (s.items.type === "number" || s.items.type === "integer") ? Number(x) : x; });
          else if (s.type === "object" || s.type === "array") { try { out[n] = JSON.parse(v); } catch (e) { bad.push(n); } }
          else if (!s.type) { try { out[n] = JSON.parse(v); } catch (e) { out[n] = v; } }
          else out[n] = v;
        });
        return { args: out, bad: bad };
      }

      function doCall() {
        var def = findTool(state.tool), k = kind(def), r = readArgs(), args = r.args;
        rpcId += 1;
        var req = { jsonrpc: "2.0", id: rpcId, method: "tools/call", params: { name: def.name, arguments: args } };
        reqPre.textContent = JSON.stringify(req, null, 2);
        var missing = (def.inputSchema.required || []).filter(function (n) { return args[n] === undefined; });
        if (r.bad.length || missing.length) {
          // The MCP SDK validates arguments against the input schema before the handler runs.
          var msg = "MCP error -32602: Invalid arguments for tool " + def.name + ": " + (missing.length ? "missing required " + missing.join(", ") : "could not parse " + r.bad.join(", "));
          showResult({ jsonrpc: "2.0", id: rpcId, error: { code: -32602, message: msg } }, null, "err", "Rejected by input-schema validation before the handler runs (as the SDK does).");
          if (def.name === "search_operators") findCnt.textContent = "";
          return;
        }
        if (k === "ported") {
          var t0 = performance.now();
          var res = TD_PORTED[def.name](eng, args);
          var ms = performance.now() - t0;
          var note = "Answered in your browser in " + (ms < 1 ? "<1" : ms.toFixed(0)) + " ms from the bundled reference data.";
          if (args.parameter_search) note += " Parameter search covers the " + eng.detailedCount + " operators whose parameters are bundled.";
          showResult({ jsonrpc: "2.0", id: rpcId, result: res }, res.content[0].text, "ok", note);
          if (def.name === "search_operators") findCnt.textContent = res._meta ? res._meta.totalResults + " match" + (res._meta.totalResults === 1 ? "" : "es") : "0 matches";
          return;
        }
        var key = canon(cleanArgs(args, def.inputSchema));
        if (k === "recorded") {
          var hit = (T.td.recorded[def.name] || []).filter(function (x) { return canon(cleanArgs(x.args, def.inputSchema)) === key; })[0];
          if (hit) {
            var rr = { content: [{ type: "text", text: hit.text }] };
            var isLive = def.name.indexOf("td_") === 0;
            showResult({ jsonrpc: "2.0", id: rpcId, result: rr }, hit.text, "ex", isLive
              ? "Recorded from the real handler with no TouchDesigner running. With the td_mcp_bridge installed, this call creates or changes nodes in a live TouchDesigner project."
              : "Recorded from the real handler (Node, same server code and data). This tool's data is not bundled in the browser demo.");
          } else {
            showResult(null, null, "none", "No recorded response for these arguments. This tool is not ported to the browser; use one of the recorded calls above.");
          }
          return;
        }
        // defense
        var exh = (T.def.examples[def.name] || []).filter(function (x) { return canon(cleanArgs(x.args, def.inputSchema)) === key; })[0];
        if (exh) {
          var txt = exh.result.content.map(function (c) { return c.text; }).join("\n");
          showResult({ jsonrpc: "2.0", id: rpcId, result: exh.result }, txt, "ex", "Example output, nothing is executed. Captured by calling the server's real handler with command execution stubbed out.", exh.probes);
        } else {
          var live = args.dry_run === false;
          showResult(null, null, "none", (live
            ? "dry_run: false would make the real server run this for real, after its pre-flight checks (dependency check, sudo session, rate limit, safeguards). Nothing is executed here. "
            : "No recorded output for these arguments. ") + "Defense tools run system commands (iptables, sysctl, auditd and so on), so they cannot run in a browser. " +
            ((T.def.examples[def.name] || []).length ? "Use one of the recorded calls above." : "Try the firewall, access_control or harden_kernel tools for recorded examples."));
        }
      }

      function showResult(envelope, text, mode, note, probes) {
        resultBox.textContent = "";
        var head = el("div", { cls: "ph" }, [el("span", { text: envelope ? (envelope.error ? "Error ← server" : "Response ← server") : "No response" })]);
        var body = el("pre");
        if (envelope && text != null) {
          var tabs = el("div", { cls: "tabs", role: "group", "aria-label": "Response view" });
          [["text", "content[0].text"], ["json", "raw JSON-RPC"]].forEach(function (v) {
            var b = el("button", { type: "button", "aria-pressed": String(state.resView === v[0]), text: v[1] });
            b.addEventListener("click", function () {
              state.resView = v[0];
              Array.prototype.forEach.call(tabs.children, function (c) { c.setAttribute("aria-pressed", String(c === b)); });
              body.textContent = state.resView === "text" ? text : JSON.stringify(envelope, null, 2);
            });
            tabs.appendChild(b);
          });
          head.appendChild(tabs);
          body.textContent = state.resView === "text" ? text : JSON.stringify(envelope, null, 2);
        } else if (envelope) {
          body.textContent = JSON.stringify(envelope, null, 2);
        }
        resultBox.appendChild(head);
        if (note) resultBox.appendChild(el("p", { cls: "lbl" + (mode === "ex" ? " ex" : mode === "err" ? " err" : ""), text: note }));
        if (envelope) resultBox.appendChild(body);
        if (probes && probes.length) {
          var p = el("div", { cls: "probe" }, ["Read-only probes the handler attempted (stubbed while recording, so live values such as a current setting are blank): "]);
          probes.forEach(function (c, i) { if (i) p.appendChild(document.createTextNode(" · ")); p.appendChild(el("code", { text: c })); });
          resultBox.appendChild(p);
        }
      }

      selectServer("td", true);
      selectTool("search_operators", { query: "noise", limit: 10 }, true);
    }

    return function cleanup() {
      alive = false;
      timers.forEach(clearTimeout);
      timers.length = 0;
    };
  }

  window.ResumeDash.registerDemo(11, {
    title: "Call an MCP tool and see what the AI gets",
    blurb: "A tool console for two published MCP servers. The TouchDesigner lookup tools (search_operators, get_operator, list_operators, compare_operators) run in your browser on the server's own operator data, with all 661 operators indexed and full parameter detail for 60, using a port of its matching code. Other TouchDesigner tools show responses recorded from the real handlers. Defense tools need a Linux host, so they show recorded dry-run output and nothing is executed.",
    source: "bottobot/touchdesigner-mcp-server: wiki/operator-data-manager.js, tools/*.js, wiki/data/processed; defense-mcp-server: src/tools/*.ts",
    mount: mount
  });
})();
