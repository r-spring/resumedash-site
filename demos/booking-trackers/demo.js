/*
 * BookingTrackers: evidence classifier demo.
 *
 * Ported from the BookingTrackers repository (rules and field names only, no venue data):
 *   trackers/OBSERVATION_SCHEMA_V2.md   bt.observation/2 record shape, value_issues, R1-R4
 *   trackers/INTERPRETATION_SCHEMA.md   counting rules, price basis order, R5-R8, M2 cancellation
 *   docs/design/DETECTION_SCHEMA_V1.md  disappearance needs a complete read; failed collection
 *                                        invents nothing; "from 120" is not an exact price
 *   docs/design/DISPLAY_SCHEMA_V1.md     interpretation labels, data-problem causes, Unavailable
 *   docs/design/booking-site-metrics/BOOKING-SITE-METRICS-SPEC.md  list-price estimate, coverage
 *
 * Everything below is EXAMPLE DATA for a fictional business ("Demo Harbour Sauna").
 * Simplified: one venue, four sessions, one check per day, no shared-inventory attribution,
 * one currency, no earned/upcoming split (all sessions are still upcoming).
 */
(function () {
  var SLUG = "booking-trackers";
  var P = ".rd-" + SLUG;

  var CSS = [
    P + "{--rd-est:var(--c);font-size:14px;line-height:1.5;color:var(--ink)}",
    P + " *{box-sizing:border-box}",
    P + " .bt-note{display:flex;flex-wrap:wrap;gap:6px 12px;align-items:center;margin:0 0 12px;color:var(--ink-2);font-size:13px}",
    P + " .bt-tag{font:600 11px/1 'JetBrains Mono',ui-monospace,monospace;letter-spacing:.04em;text-transform:uppercase;padding:5px 8px;border-radius:999px;border:1px dashed var(--ink-3);color:var(--ink-2)}",
    P + " .bt-skill{margin:0 0 14px;padding:8px 12px;border-left:3px solid var(--c);background:var(--surface-2);border-radius:0 8px 8px 0;font-size:13px;color:var(--ink-2)}",
    P + " .bt-panel{background:var(--surface-2);border:1px solid var(--line);border-radius:12px;padding:12px;margin:0 0 12px}",
    P + " h4{font:600 13px/1.3 'Space Grotesk',Inter,sans-serif;letter-spacing:.02em;text-transform:uppercase;color:var(--ink-2);margin:0 0 8px}",
    P + " .bt-step{display:flex;gap:8px;align-items:center}",
    P + " .bt-step input[type=range]{flex:1;min-width:0;accent-color:var(--c);height:28px}",
    P + " button,select{font:inherit;color:var(--ink);background:var(--surface);border:1px solid var(--line);border-radius:8px;padding:6px 10px;cursor:pointer;min-height:36px}",
    P + " button:hover{border-color:var(--ink-3)}",
    P + " button:focus-visible,input:focus-visible,select:focus-visible,summary:focus-visible{outline:2px solid var(--c);outline-offset:2px}",
    P + " .bt-daylabel{font:600 15px/1.2 'Space Grotesk',Inter,sans-serif;min-width:64px;text-align:center}",
    P + " .bt-strip{display:grid;grid-template-columns:repeat(8,1fr);gap:4px;margin-top:8px}",
    P + " .bt-strip button{min-height:34px;padding:2px 0;font:500 12px/1.1 'JetBrains Mono',ui-monospace,monospace;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px}",
    P + " .bt-strip button .s{font-size:10px;color:var(--ink-3)}",
    P + " .bt-strip button.is-missed{border-style:dashed;background:repeating-linear-gradient(135deg,transparent 0 5px,color-mix(in srgb,var(--ink-3) 18%,transparent) 5px 7px)}",
    P + " .bt-strip button.is-future{opacity:.5}",
    P + " .bt-strip button[aria-current=true]{border-color:var(--c);box-shadow:inset 0 -3px 0 var(--c)}",
    P + " .bt-toggles{display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:10px;margin-top:12px}",
    P + " fieldset{border:1px solid var(--line);border-radius:10px;margin:0;padding:8px 10px 10px;background:var(--surface);min-width:0}",
    P + " legend{font-size:12px;color:var(--ink-2);padding:0 4px}",
    P + " .bt-check{display:flex;gap:8px;align-items:flex-start;cursor:pointer}",
    P + " .bt-check input{margin-top:3px;accent-color:var(--c);width:16px;height:16px;flex:none}",
    P + " .bt-seg{display:flex;flex-wrap:wrap;gap:4px}",
    P + " .bt-seg label{display:flex;align-items:center;gap:6px;padding:4px 8px;border:1px solid var(--line);border-radius:8px;cursor:pointer;font-size:13px}",
    P + " .bt-seg input{accent-color:var(--c);margin:0}",
    P + " .bt-seg label:has(input:checked){border-color:var(--c);background:color-mix(in srgb,var(--c) 10%,transparent)}",
    P + " .bt-tiles{display:grid;grid-template-columns:repeat(auto-fit,minmax(max(140px,30%),1fr));gap:8px;margin:0 0 12px}",
    P + " .bt-tile{background:var(--surface);border:1px solid var(--line);border-radius:10px;padding:10px 12px;min-width:0}",
    P + " .bt-tile .k{font-size:12px;color:var(--ink-2)}",
    P + " .bt-tile .v{font:600 22px/1.25 'Space Grotesk',Inter,sans-serif;margin:2px 0;overflow-wrap:anywhere}",
    P + " .bt-tile .v.is-unavail{font-size:17px;color:var(--ink-2)}",
    P + " .bt-tile .d{font-size:12px;color:var(--ink-3);overflow-wrap:anywhere}",
    P + " .bt-tile.est{border-top:3px solid var(--rd-est)}",
    P + " .bt-tile.obs{border-top:3px solid var(--ink-2)}",
    P + " .bt-tile.unk{border-top:3px dashed var(--ink-3)}",
    P + " .bt-tile.conf{border-top:3px solid var(--line)}",
    P + " .bt-leftout{margin:4px 0 0;padding:0;list-style:none;font-size:12px;color:var(--ink-2)}",
    P + " .bt-leftout li{padding-left:12px;position:relative}",
    P + " .bt-leftout li:before{content:'';position:absolute;left:0;top:7px;width:6px;height:6px;border:1px dashed var(--ink-3);border-radius:2px}",
    P + " .bt-bar{display:flex;height:14px;border-radius:7px;overflow:hidden;background:var(--surface);border:1px solid var(--line);margin:6px 0 4px}",
    P + " .bt-bar span{display:block;height:100%}",
    P + " .bt-bar .o{background:var(--ink-2)}",
    P + " .bt-bar .e{background:var(--rd-est)}",
    P + " .bt-bar .a{background:transparent}",
    P + " .bt-legend{display:flex;flex-wrap:wrap;gap:4px 12px;font-size:12px;color:var(--ink-2)}",
    P + " .bt-legend i{display:inline-block;width:10px;height:10px;border-radius:2px;margin-right:4px;vertical-align:-1px;border:1px solid var(--line)}",
    P + " .bt-cols{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,330px),1fr));gap:12px}",
    P + " .bt-env{font:12px/1.5 'JetBrains Mono',ui-monospace,monospace;color:var(--ink-2);margin:0 0 8px;overflow-wrap:anywhere}",
    P + " .bt-cards{display:grid;gap:8px}",
    P + " .bt-card{background:var(--surface);border:1px solid var(--line);border-radius:10px;padding:8px 10px;min-width:0}",
    P + " .bt-card.is-gone{border-style:dashed}",
    P + " .bt-card .h{display:flex;justify-content:space-between;gap:8px;align-items:baseline;flex-wrap:wrap}",
    P + " .bt-card .h b{font-weight:600}",
    P + " .bt-card .id{font:11px/1.4 'JetBrains Mono',ui-monospace,monospace;color:var(--ink-3);overflow-wrap:anywhere}",
    P + " .bt-kv{display:grid;grid-template-columns:auto 1fr;gap:1px 10px;font:12px/1.5 'JetBrains Mono',ui-monospace,monospace;margin:6px 0}",
    P + " .bt-kv dt{color:var(--ink-3)}",
    P + " .bt-kv dd{margin:0;overflow-wrap:anywhere}",
    P + " .bt-kv dd.null{color:var(--ink-3);font-style:italic}",
    P + " .bt-badge{display:inline-block;font:600 11px/1 Inter,system-ui,sans-serif;padding:4px 7px;border-radius:999px;white-space:nowrap;border:1px solid transparent}",
    P + " .bt-badge.est{background:color-mix(in srgb,var(--rd-est) 16%,transparent);border-color:var(--rd-est);color:var(--ink)}",
    P + " .bt-badge.obs{background:var(--surface-2);border-color:var(--ink-2);color:var(--ink)}",
    P + " .bt-badge.unk{border:1px dashed var(--ink-3);color:var(--ink-2)}",
    P + " .bt-badge.gap{border:1px dashed var(--ink-3);color:var(--ink-2);background:repeating-linear-gradient(135deg,transparent 0 4px,color-mix(in srgb,var(--ink-3) 18%,transparent) 4px 6px)}",
    P + " .bt-badge.none{border-color:var(--line);color:var(--ink-3)}",
    P + " .bt-why{font-size:12px;color:var(--ink-2);margin:4px 0 0}",
    P + " .bt-ledger{list-style:none;margin:0;padding:0;max-height:430px;overflow:auto;border:1px solid var(--line);border-radius:10px;background:var(--surface)}",
    P + " .bt-ledger li{padding:8px 10px;border-bottom:1px solid var(--line);display:grid;grid-template-columns:52px 1fr;gap:2px 8px}",
    P + " .bt-ledger li:last-child{border-bottom:0}",
    P + " .bt-ledger li.is-now{background:color-mix(in srgb,var(--c) 7%,transparent)}",
    P + " .bt-ledger .day{font:600 12px/1.4 'JetBrains Mono',ui-monospace,monospace;color:var(--ink-3)}",
    P + " .bt-ledger .txt{min-width:0}",
    P + " .bt-ledger .rule{font:11px/1.4 'JetBrains Mono',ui-monospace,monospace;color:var(--ink-3);overflow-wrap:anywhere}",
    P + " .bt-fail{background:var(--surface);border:1px dashed var(--ink-3);border-radius:10px;padding:10px}",
    P + " details{margin-top:8px}",
    P + " summary{cursor:pointer;font-size:13px;color:var(--ink-2);padding:4px 0}",
    P + " pre{font:11px/1.45 'JetBrains Mono',ui-monospace,monospace;background:var(--surface);border:1px solid var(--line);border-radius:8px;padding:8px;max-height:320px;overflow:auto;white-space:pre-wrap;overflow-wrap:anywhere;margin:6px 0 0;color:var(--ink-2)}",
    P + " .bt-foot{font-size:12px;color:var(--ink-3);margin:10px 0 0}",
    P + " .bt-sr{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}",
    "@media (max-width:420px){" + P + " .bt-strip button .s{display:none}" + P + " .bt-tile .v{font-size:19px}}"
  ].join("\n");

  // ---------- EXAMPLE DATA (fictional business, synthetic numbers) ----------
  var CUR = "EUR";
  var TZ = "Europe/Amsterdam";
  var DAYS = [
    { n: 1, wd: "Fri", date: "2026-03-06" }, { n: 2, wd: "Sat", date: "2026-03-07" },
    { n: 3, wd: "Sun", date: "2026-03-08" }, { n: 4, wd: "Mon", date: "2026-03-09" },
    { n: 5, wd: "Tue", date: "2026-03-10" }, { n: 6, wd: "Wed", date: "2026-03-11" },
    { n: 7, wd: "Thu", date: "2026-03-12" }, { n: 8, wd: "Fri", date: "2026-03-13" }
  ];
  // units_remaining per daily check; null = not on the calendar at a complete read.
  var SESS = [
    { id: "dhs:2026-03-14T10:00:community-90", short: "Sat 10:00 seats", name: "Community sauna, 90 min",
      start: "2026-03-14T09:00:00Z", end: "2026-03-14T10:30:00Z", unit: "seat", offered: 12,
      rem: [7, 7, 6, 4, 4, 3, 1, 0], price: "fixed28" },
    { id: "dhs:2026-03-14T18:00:community-90", short: "Sat 18:00 seats", name: "Community sauna, 90 min",
      start: "2026-03-14T17:00:00Z", end: "2026-03-14T18:30:00Z", unit: "seat", offered: 12,
      rem: [12, 11, 11, 9, 10, 8, 6, 5], price: "toggle18" },
    { id: "dhs:2026-03-14T20:00:private-room", short: "Sat 20:00 private", name: "Private sauna room, whole session (up to 8 guests)",
      start: "2026-03-14T19:00:00Z", end: "2026-03-14T20:30:00Z", unit: "private_booking", offered: 1, capacity: 8,
      rem: [1, 1, 1, 1, 0, 0, 0, 0], price: "togglePriv" },
    { id: "dhs:2026-03-15T09:00:community-90", short: "Sun 09:00 seats", name: "Community sauna, 90 min",
      start: "2026-03-15T08:00:00Z", end: "2026-03-15T09:30:00Z", unit: "seat", offered: 10,
      rem: [10, 9, 8, 8, null, null, null, null], price: "fixed26" }
  ];
  var DROP_IN = 28; // example drop-in seat price used by the private fallback

  // Price evidence for a session under the current toggles (bt.observation/2 price hierarchy).
  function priceFor(s, o) {
    if (s.price === "fixed28") return { ok: true, amount: 28, basis: "website_fallback", raw: "EUR 28 per person" };
    if (s.price === "fixed26") return { ok: true, amount: 26, basis: "website_fallback", raw: "EUR 26 per person" };
    if (s.price === "toggle18") {
      if (o.price18 === "exact") return { ok: true, amount: 32, basis: "exact_backend", raw: "price: 32.00" };
      if (o.price18 === "from") return { ok: false, code: "price_not_exact", cause: "Only a “from” price was shown",
        raw: "from EUR 25", detail: "“from EUR 25” does not establish an exact offering price (amount stays null)" };
      return { ok: false, code: "missing_amount", cause: "No price published", raw: null, detail: "No price on the page or in the booking response" };
    }
    if (s.price === "togglePriv") {
      if (o.privPrice === "stated") return { ok: true, amount: 240, basis: "website_fallback", raw: "Private room EUR 240" };
      return { ok: true, amount: DROP_IN * s.capacity, basis: "drop_in_times_capacity", raw: null,
        detail: "No whole-room price published: drop-in EUR " + DROP_IN + " × capacity " + s.capacity };
    }
  }

  function money(v) { return CUR + " " + v.toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/, ","); }
  function unitWord(u, n) { return u === "seat" ? (n === 1 ? "seat" : "seats") : (n === 1 ? "private booking" : "private bookings"); }
  function esc(t) { return String(t).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }

  // ---------- The classifier: replays checks 1..d under the rules ----------
  function classify(d, o) {
    var events = [];
    var st = SESS.map(function (s) {
      return { s: s, seen: false, firstDay: null, prev: null, lastSeenDay: null, status: "unseen",
        opening: 0, dec: 0, inc: 0, price: priceFor(s, o) };
    });
    var complete = 0, asOf = null;
    for (var i = 0; i <= d; i++) {
      if (o.missed[i]) {
        events.push({ day: i, cls: "gap", label: "Coverage gap", who: "Whole check",
          text: "Collection failed. Failure receipt kept; no disappearance, sale or zero is invented for this day.",
          rule: "DETECTION_SCHEMA_V1 §7: a failed collection produces a collection result, not a business change" });
        continue;
      }
      complete++; asOf = i;
      st.forEach(function (x) {
        var r = x.s.rem[i], present = r !== null;
        var cancelled = x.s.id.indexOf("2026-03-15") > 0 && o.cancelled;
        if (x.status === "disappeared" || x.status === "cancelled") return; // repeated absence: no repeat event
        if (present && !x.seen) {
          x.seen = true; x.firstDay = i; x.prev = r; x.lastSeenDay = i; x.status = "active";
          x.opening = x.s.offered - r;
          var lateNote = i > 0 ? " First check was missed, so earlier movement is folded into this opening figure." : "";
          events.push({ day: i, cls: "obs", label: "Unavailable at first check", who: x.s.short, sid: x.s.id,
            text: x.opening + " of " + x.s.offered + " " + unitWord(x.s.unit, x.s.offered) + " already unavailable. Opening state, cause unknown: not counted as new bookings." + lateNote,
            rule: "INTERPRETATION_SCHEMA: initial_unavailable_units = offered − remaining at first observation" });
          if (!x.price.ok) {
            events.push({ day: i, cls: "unk", label: "Value unknown", who: x.s.short, sid: x.s.id,
              text: x.price.detail + ". Offering accepted with price_evidence: []; counts stay, only its money is withheld.",
              rule: "OBSERVATION_SCHEMA_V2 R3: value_issues[" + x.price.code + "]" });
          } else if (x.price.basis === "drop_in_times_capacity") {
            events.push({ day: i, cls: "est", label: "Price fallback", who: x.s.short, sid: x.s.id,
              text: x.price.detail + " = " + money(x.price.amount) + " per whole booking (approved fallback, not a published tariff).",
              rule: "INTERPRETATION_SCHEMA pricing step 3: price_basis drop_in_times_capacity" });
          }
          return;
        }
        if (present) {
          var diff = x.prev - r;
          var span = x.lastSeenDay < i - 1 ? " (interval Day " + (x.lastSeenDay + 1) + "–" + (i + 1) + ", spans a missed check)" : "";
          if (diff > 0) {
            x.dec += diff;
            events.push({ day: i, cls: "est", label: "Estimated booking increase", who: x.s.short, sid: x.s.id,
              text: "Remaining " + x.prev + " → " + r + ": " + diff + " " + unitWord(x.s.unit, diff) + " counted as estimated bookings under the counting policy" + span + ". Not a confirmed purchase; no purchase time is invented.",
              rule: "INTERPRETATION_SCHEMA: a decline in remaining is a candidate sale movement" });
          } else if (diff < 0) {
            x.inc += -diff;
            events.push({ day: i, cls: "obs", label: "Availability returned", who: x.s.short, sid: x.s.id,
              text: "Remaining " + x.prev + " → " + r + ": " + (-diff) + " " + unitWord(x.s.unit, -diff) + " came back. Kept as returned availability, not proof of a refund" + span + ".",
              rule: "INTERPRETATION_SCHEMA: increases are retained separately as returned availability" });
          }
          x.prev = r; x.lastSeenDay = i;
          return;
        }
        if (x.seen) { // absent from a complete read after being present
          if (cancelled) {
            x.status = "cancelled";
            events.push({ day: i, cls: "obs", label: "Cancelled by venue", who: x.s.short, sid: x.s.id,
              text: "Left the calendar; the session's own lookup states it was cancelled. No sale, no fault; places it gives back are not a return. Leaves every total as a note.",
              rule: "INTERPRETATION_SCHEMA decision M2: session_cancelled" });
          } else {
            x.status = "disappeared";
            events.push({ day: i, cls: "unk", label: "Session left the booking page", who: x.s.short, sid: x.s.id,
              text: "Absent from a complete read (last seen Day " + (x.lastSeenDay + 1) + "). Sold out, closed or removed? Unknown. Not a sale: the session leaves every total and is named.",
              rule: "DETECTION_SCHEMA_V1 §8 disappeared; INTERPRETATION_SCHEMA R8: left out, never estimated" });
          }
        }
      });
    }

    // Totals over published rows (R8: sum what is complete, name what is left out).
    var t = { seat: { opening: 0, dec: 0, inc: 0, offered: 0, remaining: 0 }, private_booking: { opening: 0, dec: 0, inc: 0, offered: 0, remaining: 0 } };
    var value = 0, valued = 0, rows = 0, unpricedUnits = 0, pricedUnits = 0;
    var leftOut = {}, notes = [], valueGaps = {};
    st.forEach(function (x) {
      if (x.status === "disappeared") { leftOut["Session left the booking page; number booked not clear"] = (leftOut["Session left the booking page; number booked not clear"] || 0) + 1; return; }
      if (x.status === "cancelled") { notes.push(x.s.short + " cancelled by the venue (source-stated): not a sale"); return; }
      if (x.status !== "active") return;
      rows++;
      var u = t[x.s.unit];
      u.opening += x.opening; u.dec += x.dec; u.inc += x.inc; u.offered += x.s.offered; u.remaining += x.prev;
      var units = x.opening + x.dec - x.inc;
      if (x.price.ok) { value += units * x.price.amount; valued++; pricedUnits += units; }
      else { valueGaps[x.price.cause] = (valueGaps[x.price.cause] || 0) + 1; unpricedUnits += units; }
    });
    return { events: events, st: st, totals: t, value: value, valued: valued, rows: rows, leftOut: leftOut,
      valueGaps: valueGaps, notes: notes, complete: complete, checks: d + 1, asOf: asOf,
      pricedUnits: pricedUnits, unpricedUnits: unpricedUnits };
  }

  // ---------- bt.observation/2 record for one check (example data) ----------
  function recordFor(i, o) {
    var day = DAYS[i];
    var t0 = day.date + "T06:10:00Z", t1 = day.date + "T06:10:41Z";
    var base = { schema: "bt.observation/2", observation_id: "obs-demo-harbour-" + day.date,
      business_id: "demo-harbour-sauna", venue_id: "demo-harbour-sauna-pier", collector_revision: "example",
      mapping_revision: "example-map-1", started_at: t0, finished_at: t1,
      collection_scope: { dates: ["2026-03-14", "2026-03-15"], venue_timezone: TZ, party_size: 1 },
      requests: ["(retained request/response references; omitted in this example)"] };
    if (o.missed[i]) {
      base.outcome = "incomplete";
      base.faults = [{ code: "COLLECTION_FAILED", detail: "booking response timed out (example)" }];
      base.offerings = []; base.diagnostic_offerings = []; base.value_issues = [];
      base.completeness = { source_rows: 0, mapped_offerings: 0, accepted_offerings: 0, excluded_offerings: 0, value_issues: 0, faults: 1 };
      return base;
    }
    var offerings = [], issues = [], lookups = [];
    SESS.forEach(function (s) {
      var r = s.rem[i];
      if (r === null) {
        if (s.id.indexOf("2026-03-15") > 0) lookups.push({ offering_id: s.id, answer: o.cancelled ? "cancelled" : "unknown" });
        return;
      }
      var p = priceFor(s, o);
      var pe = [];
      if (p.ok && p.basis !== "drop_in_times_capacity") pe.push({ amount: p.amount.toFixed(2), currency: CUR, unit: s.unit, basis: p.basis, raw_value: p.raw, observed_at: t1 });
      if (p.ok && p.basis === "drop_in_times_capacity") pe.push({ drop_in_amount: DROP_IN.toFixed(2), currency: CUR, unit: "seat", capacity: s.capacity, capacity_basis: "published room capacity (example)", whole_booking_search: "no whole-room price found (example)" });
      if (!p.ok) issues.push({ code: p.code, field: "price_evidence", offering_ids: [s.id], detail: p.detail, evidence: p.raw ? { raw_value: p.raw } : undefined });
      offerings.push({
        offering_id: s.id, source_identity: { event_id: "ev-" + s.id.split(":")[1] },
        offering_name: s.name, unit_of_sale: s.unit,
        inventory_relationships: [{ relationship: "independent", evidence: "separate room and time (example)" }],
        session_start: s.start, session_end: s.end, venue_timezone: TZ, observed_at: t1,
        units_offered: s.offered, units_remaining: r, condition: r === 0 ? "sold_out" : "available",
        source_condition: [{ source_field_locator: "remainingCapacity", raw_value: r }],
        price_evidence: pe, provenance: "(field locators per value; omitted in this example)"
      });
    });
    base.outcome = "complete";
    base.completeness = { source_rows: offerings.length, mapped_offerings: offerings.length, accepted_offerings: offerings.length,
      excluded_offerings: 0, value_issues: issues.length, faults: 0 };
    base.offerings = offerings; base.diagnostic_offerings = []; base.value_issues = issues; base.faults = [];
    if (lookups.length) base.event_lookups = lookups;
    return base;
  }

  // ---------- UI ----------
  function mount(container) {
    if (!document.getElementById("rd-style-" + SLUG)) {
      var st = document.createElement("style"); st.id = "rd-style-" + SLUG; st.textContent = CSS;
      document.head.appendChild(st);
    }
    var root = document.createElement("div");
    root.className = "rd-" + SLUG;
    var DEFAULTS = function () { return { day: 3, missed: {}, price18: "exact", privPrice: "stated", cancelled: false }; };
    var o = DEFAULTS();
    var timer = null;

    root.innerHTML =
      '<div class="bt-note"><span class="bt-tag">Example data</span><span><b>Demo Harbour Sauna</b> is fictional; every number here is synthetic. Daily checks of its public booking page before a weekend.</span></div>' +
      '<p class="bt-skill">Technique: evidence-first data modelling. A strict observation schema plus deterministic rules: a vanished slot is never a confirmed sale, unknown money stays unknown, and every gap in coverage stays visible.</p>' +
      '<div class="bt-panel">' +
        '<div class="bt-step">' +
          '<button type="button" data-act="prev" aria-label="Previous check">◀</button>' +
          '<span class="bt-daylabel" aria-live="polite" data-ref="daylabel"></span>' +
          '<input type="range" min="1" max="8" step="1" data-ref="range" aria-label="Check day">' +
          '<button type="button" data-act="next" aria-label="Next check">▶</button>' +
          '<button type="button" data-act="play" data-ref="play">Play</button>' +
        '</div>' +
        '<div class="bt-strip" data-ref="strip" role="group" aria-label="Daily checks"></div>' +
        '<div class="bt-toggles">' +
          '<fieldset><legend>Collector</legend><label class="bt-check"><input type="checkbox" data-ref="missed"><span data-ref="missedText"></span></label></fieldset>' +
          '<fieldset><legend>Sat 18:00 seat price on the page</legend><div class="bt-seg">' +
            '<label><input type="radio" name="bt-p18" value="exact">EUR 32</label>' +
            '<label><input type="radio" name="bt-p18" value="from">“from EUR 25”</label>' +
            '<label><input type="radio" name="bt-p18" value="none">Not shown</label></div></fieldset>' +
          '<fieldset><legend>Sat 20:00 private room price</legend><div class="bt-seg">' +
            '<label><input type="radio" name="bt-pp" value="stated">EUR 240 stated</label>' +
            '<label><input type="radio" name="bt-pp" value="fallback">Not stated</label></div></fieldset>' +
          '<fieldset><legend>Sun 09:00 session vanishes on Day 5</legend><label class="bt-check"><input type="checkbox" data-ref="cancel"><span>Venue’s own lookup says <b>cancelled</b>, not booked</span></label></fieldset>' +
        '</div>' +
      '</div>' +
      '<div class="bt-tiles" data-ref="tiles"></div>' +
      '<div class="bt-panel" style="padding:10px 12px"><h4>Seats on the counted sessions</h4><div class="bt-bar" data-ref="bar" role="img"></div>' +
        '<div class="bt-legend"><span><i style="background:var(--ink-2)"></i>Unavailable at first check (observed)</span><span><i style="background:var(--c)"></i>Estimated bookings since</span><span><i></i>Still available (observed)</span></div></div>' +
      '<div class="bt-cols">' +
        '<section><h4 data-ref="obsTitle"></h4><div data-ref="obs"></div></section>' +
        '<section><h4>Evidence ledger, newest first</h4><ul class="bt-ledger" data-ref="ledger"></ul></section>' +
      '</div>' +
      '<p class="bt-foot">Rules ported from the project’s observation (bt.observation/2) and interpretation (bt.interpretation/1) contracts. Simplified: one venue, four sessions, one currency, no shared-inventory attribution. <button type="button" data-act="reset">Reset example</button></p>';

    container.appendChild(root);
    var $ = function (r) { return root.querySelector('[data-ref="' + r + '"]'); };
    var range = $("range"), strip = $("strip");

    DAYS.forEach(function (d, i) {
      var b = document.createElement("button");
      b.type = "button"; b.dataset.day = i;
      b.innerHTML = "D" + d.n + '<span class="s">' + d.wd + "</span>";
      strip.appendChild(b);
    });

    function stopPlay() { if (timer) { clearInterval(timer); timer = null; } $("play").textContent = "Play"; }
    function setDay(i) { o.day = Math.max(0, Math.min(7, i)); render(); }

    function render() {
      var r = classify(o.day, o);
      var day = DAYS[o.day];
      range.value = o.day + 1;
      $("daylabel").textContent = "Day " + day.n;
      Array.prototype.forEach.call(strip.children, function (b, i) {
        b.classList.toggle("is-missed", !!o.missed[i]);
        b.classList.toggle("is-future", i > o.day);
        b.setAttribute("aria-current", i === o.day ? "true" : "false");
        b.setAttribute("aria-label", "Day " + (i + 1) + (o.missed[i] ? ", missed" : ", complete"));
      });
      $("missed").checked = !!o.missed[o.day];
      $("missedText").innerHTML = "Collector <b>missed Day " + day.n + "</b> (request failed)";
      root.querySelector('input[name="bt-p18"][value="' + o.price18 + '"]').checked = true;
      root.querySelector('input[name="bt-pp"][value="' + o.privPrice + '"]').checked = true;
      $("cancel").checked = o.cancelled;

      // tiles
      var s = r.totals.seat, pv = r.totals.private_booking;
      var tiles = [];
      tiles.push(tile("conf", "Confirmed sales", "None", "A public booking page cannot confirm a purchase. Unavailable is not sold.", true));
      if (r.asOf === null) {
        tiles.push(tile("est", "Estimated seat bookings", "Unavailable", "No complete check yet.", true));
        tiles.push(tile("est", "Estimated private bookings", "Unavailable", "No complete check yet.", true));
      } else {
        tiles.push(tile("est", "Estimated seat bookings", String(s.dec - s.inc),
          "Net new since first check: +" + s.dec + " decreases, −" + s.inc + " returned. Plus " + s.opening + " unavailable at first check, kept separate."));
        tiles.push(tile("est", "Estimated private bookings", String(pv.dec - pv.inc),
          "Whole-room units, never multiplied by guest capacity. " + pv.opening + " unavailable at first check."));
      }
      var gapLines = Object.keys(r.valueGaps).map(function (k) { return "Leaves out " + r.valueGaps[k] + " session" + (r.valueGaps[k] > 1 ? "s" : "") + ": " + k.toLowerCase() + "."; });
      Object.keys(r.leftOut).forEach(function (k) { gapLines.push("Leaves out " + r.leftOut[k] + " session" + (r.leftOut[k] > 1 ? "s" : "") + " that left the booking page; what happened to its bookings is unknown."); });
      r.notes.forEach(function (n) { gapLines.push("Note: " + n + "."); });
      if (r.valued === 0) {
        tiles.push(tile("est", "Estimated booking value", r.rows ? "Value unavailable" : "Unavailable",
          "Nothing in scope can be valued; never shown as " + CUR + " 0.00.", true, gapLines));
      } else {
        tiles.push(tile("est", "Estimated booking value", money(r.value),
          "List-price estimate, not collected revenue. Includes opening units. " + r.pricedUnits + " booked units priced" + (r.unpricedUnits ? ", " + r.unpricedUnits + " without a price" : "") + ".", false, gapLines));
      }
      var unkCount = Object.keys(r.leftOut).reduce(function (a, k) { return a + r.leftOut[k]; }, 0) + Object.keys(r.valueGaps).reduce(function (a, k) { return a + r.valueGaps[k]; }, 0);
      tiles.push(tile("unk", "Unknown, kept unknown", String(unkCount),
        unkCount ? "Sessions with a vanished state or missing money. Named, never filled in or zeroed." : "Nothing unknown at this point."));
      var pct = Math.round(100 * r.complete / r.checks);
      tiles.push(tile("obs", "Check coverage", pct + "%",
        r.complete + " of " + r.checks + " daily checks complete" + (r.asOf !== null ? ". As of Day " + (r.asOf + 1) + "." : ".")));
      $("tiles").innerHTML = tiles.join("");

      // bar (seat units only, counted sessions)
      var bar = $("bar");
      if (s.offered) {
        var net = Math.max(0, s.dec - s.inc), avail = s.remaining;
        var w = function (n) { return (100 * n / s.offered).toFixed(2) + "%"; };
        bar.innerHTML = '<span class="o" style="width:' + w(s.opening) + '"></span><span class="e" style="width:' + w(net) + '"></span><span class="a" style="width:' + w(avail) + '"></span>';
        bar.setAttribute("aria-label", s.offered + " seats offered: " + s.opening + " unavailable at first check, " + net + " estimated bookings since, " + avail + " still available");
      } else { bar.innerHTML = ""; bar.setAttribute("aria-label", "No counted seat sessions"); }

      // observation for this check
      $("obsTitle").textContent = "Day " + day.n + " check (" + day.wd + " " + day.date + ")";
      var rec = recordFor(o.day, o);
      var dayEvents = {};
      r.events.forEach(function (e) { if (e.day === o.day && e.sid) (dayEvents[e.sid] = dayEvents[e.sid] || []).push(e); });
      var html = '<p class="bt-env">schema <b>' + rec.schema + '</b> · outcome <b>' + rec.outcome + '</b><br>completeness ' +
        esc(JSON.stringify(rec.completeness)) + "</p>";
      if (o.missed[o.day]) {
        html += '<div class="bt-fail"><span class="bt-badge gap">Coverage gap</span><p class="bt-why">Failure receipt instead of a padded record: <code>offerings: []</code>, one run-level fault. Nothing is compared against this day, so nothing can vanish or sell here. The next complete check compares against Day ' +
          (lastCompleteBefore(o.day) === null ? "— (none yet)" : (lastCompleteBefore(o.day) + 1)) + ".</p></div>";
      } else {
        html += '<div class="bt-cards">';
        SESS.forEach(function (sx) {
          var off = null;
          rec.offerings.forEach(function (x) { if (x.offering_id === sx.id) off = x; });
          var xs = r.st.filter(function (q) { return q.s.id === sx.id; })[0];
          var evs = dayEvents[sx.id] || [];
          var badges = evs.length ? evs.map(function (e) { return '<span class="bt-badge ' + e.cls + '">' + esc(e.label) + "</span>"; }).join(" ")
            : (off ? '<span class="bt-badge none">No change</span>' : '<span class="bt-badge none">' + (xs.status === "unseen" ? "Not seen yet" : "Still absent: no repeat event") + "</span>");
          if (!off) {
            html += '<div class="bt-card is-gone"><div class="h"><b>' + esc(sx.short) + "</b>" + badges + '</div><div class="id">' + esc(sx.id) +
              '</div><dl class="bt-kv"><dt>offering_present</dt><dd>false</dd><dt>units_remaining</dt><dd class="null">unknown (not copied forward)</dd>' +
              (rec.event_lookups ? "<dt>event_lookups</dt><dd>" + esc(rec.event_lookups[0].answer) + "</dd>" : "") + "</dl>" +
              evs.map(function (e) { return '<p class="bt-why">' + esc(e.text) + "</p>"; }).join("") + "</div>";
            return;
          }
          var pe = off.price_evidence.length ? (off.price_evidence[0].amount ? off.price_evidence[0].currency + " " + off.price_evidence[0].amount + " · " + off.price_evidence[0].basis
            : "drop-in " + off.price_evidence[0].drop_in_amount + " × capacity " + off.price_evidence[0].capacity) : null;
          html += '<div class="bt-card"><div class="h"><b>' + esc(sx.short) + "</b><span>" + badges + '</span></div><div class="id">' + esc(sx.id) + "</div>" +
            '<dl class="bt-kv"><dt>unit_of_sale</dt><dd>' + off.unit_of_sale + "</dd><dt>units_offered</dt><dd>" + off.units_offered +
            "</dd><dt>units_remaining</dt><dd>" + off.units_remaining + "</dd><dt>condition</dt><dd>" + off.condition +
            "</dd><dt>price_evidence</dt><dd" + (pe ? ">" + esc(pe) : ' class="null">[] (value_issues: ' + esc(priceFor(sx, o).code) + ")") + "</dd></dl>" +
            evs.map(function (e) { return '<p class="bt-why">' + esc(e.text) + "</p>"; }).join("") + "</div>";
        });
        html += "</div>";
      }
      html += '<details><summary>Raw bt.observation/2 record for Day ' + day.n + ' (example)</summary><pre>' + esc(JSON.stringify(rec, null, 2)) + "</pre></details>";
      $("obs").innerHTML = html;

      // ledger
      var led = r.events.slice().reverse().map(function (e) {
        return '<li class="' + (e.day === o.day ? "is-now" : "") + '"><span class="day">D' + (e.day + 1) + '</span><div class="txt"><span class="bt-badge ' + e.cls + '">' + esc(e.label) +
          "</span> <b>" + esc(e.who) + '</b><div class="bt-why">' + esc(e.text) + '</div><div class="rule">' + esc(e.rule) + "</div></div></li>";
      });
      $("ledger").innerHTML = led.length ? led.join("") : '<li><span class="day"></span><div class="txt bt-why">No evidence yet.</div></li>';
    }

    function lastCompleteBefore(i) { for (var k = i - 1; k >= 0; k--) if (!o.missed[k]) return k; return null; }

    function tile(cls, k, v, d, unavail, lines) {
      return '<div class="bt-tile ' + cls + '"><div class="k">' + esc(k) + '</div><div class="v' + (unavail ? " is-unavail" : "") + '">' + esc(v) +
        '</div><div class="d">' + esc(d) + "</div>" + (lines && lines.length ? '<ul class="bt-leftout">' + lines.map(function (l) { return "<li>" + esc(l) + "</li>"; }).join("") + "</ul>" : "") + "</div>";
    }

    function onClick(e) {
      var b = e.target.closest("button");
      if (!b || !root.contains(b)) return;
      if (b.dataset.day !== undefined) { stopPlay(); setDay(+b.dataset.day); return; }
      var act = b.dataset.act;
      if (act === "prev") { stopPlay(); setDay(o.day - 1); }
      else if (act === "next") { stopPlay(); setDay(o.day + 1); }
      else if (act === "reset") { stopPlay(); o = DEFAULTS(); render(); }
      else if (act === "play") {
        if (timer) { stopPlay(); return; }
        if (o.day >= 7) o.day = 0;
        render();
        $("play").textContent = "Pause";
        timer = setInterval(function () {
          if (document.hidden) return;
          if (o.day >= 7) { stopPlay(); return; }
          setDay(o.day + 1);
        }, 1300);
      }
    }
    function onInput(e) {
      var t = e.target;
      if (t === range) { stopPlay(); setDay(+range.value - 1); }
      else if (t === $("missed")) { o.missed[o.day] = t.checked; render(); }
      else if (t === $("cancel")) { o.cancelled = t.checked; render(); }
      else if (t.name === "bt-p18") { o.price18 = t.value; render(); }
      else if (t.name === "bt-pp") { o.privPrice = t.value; render(); }
    }
    root.addEventListener("click", onClick);
    root.addEventListener("input", onInput);
    root.addEventListener("change", onInput);
    render();

    return function () {
      stopPlay();
      root.removeEventListener("click", onClick);
      root.removeEventListener("input", onInput);
      root.removeEventListener("change", onInput);
      root.remove();
    };
  }

  window.ResumeDash.registerDemo(4, {
    title: "Classify booking evidence day by day",
    blurb: "Step through daily checks of a fictional sauna's booking page and toggle missed checks, hidden prices and a venue cancellation. The real BookingTrackers rules decide what counts as an estimated booking, what stays unknown and how coverage is reported. Simplified to one venue and four sessions; all numbers are example data.",
    source: "bookingtrackers: trackers/OBSERVATION_SCHEMA_V2.md, trackers/INTERPRETATION_SCHEMA.md, docs/design/DETECTION_SCHEMA_V1.md, docs/design/DISPLAY_SCHEMA_V1.md",
    mount: mount
  });
})();
